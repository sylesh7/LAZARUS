// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

import {IQorePQC} from "./interfaces/IQorePQC.sol";

/// @title LazarusControl — fencing authority for resurrectable AI agents.
/// @notice Epoch + holder per agent; takeovers need a quorum of host ML-DSA-87
///         approvals verified by the QoreChain pqcVerify precompile against each
///         host's on-chain key (pqcKeyStatus, possession proven). Conflicting
///         signed heartbeats slash a host bond.
contract LazarusControl {
    // ───────────── constants ─────────────
    IQorePQC internal constant PQC_VERIFY = IQorePQC(0x0000000000000000000000000000000000000a01);
    IQorePQC internal constant PQC_STATUS = IQorePQC(0x0000000000000000000000000000000000000a02);
    address internal constant BURN = 0x000000000000000000000000000000000000dEaD;

    bytes32 public constant TYPEHASH_REG = keccak256("Lazarus/Register/v1");
    bytes32 public constant TYPEHASH_HB = keccak256("Lazarus/Heartbeat/v1");
    bytes32 public constant TYPEHASH_AP = keccak256("Lazarus/Approval/v1");
    bytes32 public constant TYPEHASH_RET = keccak256("Lazarus/Retire/v1");

    uint256 internal constant PK_LEN = 2592;
    uint256 internal constant SIG_LEN = 4627;
    uint256 internal constant MAX_HOSTS = 8;
    uint8 internal constant ALG_ML_DSA_87 = 1;

    // ───────────── types ─────────────
    struct Registration {
        bytes32 agentId;
        address[] hosts;
        uint8 threshold;
        bytes32 wallet;
        uint64 leaseBlocks;
        uint64 graceBlocks;
    }

    struct Takeover {
        bytes32 agentId;
        uint64 newEpoch;
        address candidate;
        bytes32 checkpoint;
        bytes32 newWallet;
    }

    struct HB {
        uint64 epoch;
        uint64 seq;
        address host;
        uint64 leaseUntil;
        bytes32 checkpoint;
    }

    struct Agent {
        bytes32 ownerKeyHash;
        address holder;
        uint64 epoch;
        uint64 leaseBlocks;
        uint64 graceBlocks;
        uint8 threshold;
        bool retired;
        bytes32 wallet;
        bytes32 checkpoint;
        uint256 epochStartBlock;
        address[] hosts;
    }

    struct AgentView {
        bool exists;
        bytes32 ownerKeyHash;
        address[] hosts;
        uint8 threshold;
        uint64 epoch;
        address holder;
        bytes32 wallet;
        bytes32 checkpoint;
        uint64 leaseBlocks;
        uint64 graceBlocks;
        uint256 epochStartBlock;
        bool retired;
    }

    // ───────────── storage ─────────────
    mapping(bytes32 => Agent) internal _agents;
    mapping(bytes32 => bytes) internal _ownerPubkey;
    mapping(bytes32 => mapping(address => uint256)) public bondOf;
    mapping(bytes32 => mapping(address => bool)) public slashed;
    uint256 private _lock = 1;

    // ───────────── events ─────────────
    event AgentRegistered(bytes32 indexed agentId, bytes32 ownerKeyHash, address[] hosts, uint8 threshold, bytes32 wallet, uint64 leaseBlocks, uint64 graceBlocks);
    event HostBonded(bytes32 indexed agentId, address indexed host, uint256 amount, uint256 total);
    event TakeoverRecorded(bytes32 indexed agentId, uint64 newEpoch, address indexed oldHolder, address indexed newHolder, bytes32 checkpoint, bytes32 newWallet, address[] approvers);
    event Equivocation(bytes32 indexed agentId, address indexed host, uint64 epoch, uint64 seq, address reporter, uint256 slashedAmount);
    event Retired(bytes32 indexed agentId);

    // ───────────── errors ─────────────
    error AgentExists();
    error UnknownAgent();
    error AgentRetired();
    error BadOwnerKey();
    error BadHosts();
    error BadThreshold();
    error BadParams();
    error HostKeyNotProven(address host);
    error BadSignature(address signer);
    error BadEpoch(uint64 expected, uint64 got);
    error NotHost(address who);
    error HostSlashed(address host);
    error CandidateIsHolder();
    error DuplicateApprover(address who);
    error NotEnoughApprovals(uint256 have, uint256 need);
    error LengthMismatch();
    error NotEquivocation();
    error NoValue();
    error Reentrancy();

    modifier nonReentrant() {
        if (_lock != 1) revert Reentrancy();
        _lock = 2;
        _;
        _lock = 1;
    }

    // ───────────── digests (ICD §6.3) ─────────────
    function digestRegister(Registration calldata r, bytes32 ownerKeyHash) public view returns (bytes32) {
        return keccak256(
            abi.encode(
                TYPEHASH_REG, block.chainid, address(this), r.agentId, ownerKeyHash,
                keccak256(abi.encode(r.hosts)), r.threshold, r.wallet, r.leaseBlocks, r.graceBlocks
            )
        );
    }

    function digestHeartbeat(bytes32 agentId, HB calldata h) public view returns (bytes32) {
        return keccak256(
            abi.encode(TYPEHASH_HB, block.chainid, address(this), agentId, h.epoch, h.seq, h.host, h.leaseUntil, h.checkpoint)
        );
    }

    function digestApproval(Takeover calldata t, address approver) public view returns (bytes32) {
        return keccak256(
            abi.encode(TYPEHASH_AP, block.chainid, address(this), t.agentId, t.newEpoch, t.candidate, t.checkpoint, t.newWallet, approver)
        );
    }

    function digestRetire(bytes32 agentId, uint64 nonce) public view returns (bytes32) {
        return keccak256(abi.encode(TYPEHASH_RET, block.chainid, address(this), agentId, nonce));
    }

    // ───────────── internal helpers ─────────────
    function _hostKey(address host) internal view returns (bytes memory pk) {
        (bool registered, uint8 alg, bytes memory key, bool proven) = PQC_STATUS.pqcKeyStatus(host);
        if (!registered || alg != ALG_ML_DSA_87 || !proven || key.length != PK_LEN) revert HostKeyNotProven(host);
        return key;
    }

    function _verify(bytes memory pubkey, bytes calldata sig, bytes32 digest, address signer) internal view {
        if (sig.length != SIG_LEN) revert BadSignature(signer);
        if (!PQC_VERIFY.pqcVerify(pubkey, sig, abi.encodePacked(digest))) revert BadSignature(signer);
    }

    function _isHost(Agent storage a, address who) internal view returns (bool) {
        for (uint256 i = 0; i < a.hosts.length; i++) if (a.hosts[i] == who) return true;
        return false;
    }

    function _agent(bytes32 agentId) internal view returns (Agent storage a) {
        a = _agents[agentId];
        if (a.epoch == 0) revert UnknownAgent();
        if (a.retired) revert AgentRetired();
    }

    // ───────────── registration ─────────────
    /// @notice Register an agent. Anyone may relay; the owner's ML-DSA-87 signature authorises it.
    function registerAgent(Registration calldata r, bytes calldata ownerPubkey, bytes calldata ownerSig) external {
        if (_agents[r.agentId].epoch != 0) revert AgentExists();
        if (ownerPubkey.length != PK_LEN) revert BadOwnerKey();
        uint256 n = r.hosts.length;
        if (n < 2 || n > MAX_HOSTS) revert BadHosts();
        if (r.threshold < 2 || r.threshold > n) revert BadThreshold();
        if (r.leaseBlocks == 0 || r.graceBlocks == 0) revert BadParams();
        for (uint256 i = 0; i < n; i++) {
            address h = r.hosts[i];
            if (h == address(0)) revert BadHosts();
            for (uint256 j = 0; j < i; j++) if (r.hosts[j] == h) revert BadHosts();
            _hostKey(h); // reverts unless registered + proven
        }
        bytes32 ownerKeyHash = keccak256(ownerPubkey);
        bytes32 d = digestRegister(r, ownerKeyHash);
        if (ownerSig.length != SIG_LEN || !PQC_VERIFY.pqcVerify(ownerPubkey, ownerSig, abi.encodePacked(d))) {
            revert BadSignature(address(0));
        }

        Agent storage a = _agents[r.agentId];
        a.ownerKeyHash = ownerKeyHash;
        a.holder = r.hosts[0];
        a.epoch = 1;
        a.leaseBlocks = r.leaseBlocks;
        a.graceBlocks = r.graceBlocks;
        a.threshold = r.threshold;
        a.wallet = r.wallet;
        a.epochStartBlock = block.number;
        for (uint256 i = 0; i < n; i++) a.hosts.push(r.hosts[i]);
        _ownerPubkey[r.agentId] = ownerPubkey;

        emit AgentRegistered(r.agentId, ownerKeyHash, r.hosts, r.threshold, r.wallet, r.leaseBlocks, r.graceBlocks);
    }

    /// @notice Add to a host's slashable bond (anyone may fund it).
    function bondHost(bytes32 agentId, address host) external payable {
        Agent storage a = _agent(agentId);
        if (msg.value == 0) revert NoValue();
        if (!_isHost(a, host)) revert NotHost(host);
        if (slashed[agentId][host]) revert HostSlashed(host);
        bondOf[agentId][host] += msg.value;
        emit HostBonded(agentId, host, msg.value, bondOf[agentId][host]);
    }

    // ───────────── takeover (Phase 9) ─────────────
    /// @notice Move the agent to `t.newEpoch` under `t.candidate`. Needs ≥ threshold distinct
    ///         non-slashed host approvals (the dead holder's does not count). First valid call wins.
    function recordTakeover(Takeover calldata t, address[] calldata approvers, bytes[] calldata sigs) external {
        Agent storage a = _agent(t.agentId);
        if (t.newEpoch != a.epoch + 1) revert BadEpoch(a.epoch + 1, t.newEpoch);
        if (!_isHost(a, t.candidate)) revert NotHost(t.candidate);
        if (slashed[t.agentId][t.candidate]) revert HostSlashed(t.candidate);
        if (t.candidate == a.holder) revert CandidateIsHolder();
        if (approvers.length != sigs.length) revert LengthMismatch();
        if (approvers.length < a.threshold) revert NotEnoughApprovals(approvers.length, a.threshold);

        for (uint256 i = 0; i < approvers.length; i++) {
            address ap = approvers[i];
            if (!_isHost(a, ap) || ap == a.holder) revert NotHost(ap);
            if (slashed[t.agentId][ap]) revert HostSlashed(ap);
            for (uint256 j = 0; j < i; j++) if (approvers[j] == ap) revert DuplicateApprover(ap);
            _verify(_hostKey(ap), sigs[i], digestApproval(t, ap), ap);
        }

        address old = a.holder;
        a.epoch = t.newEpoch;
        a.holder = t.candidate;
        a.checkpoint = t.checkpoint;
        a.wallet = t.newWallet;
        a.epochStartBlock = block.number;
        emit TakeoverRecorded(t.agentId, t.newEpoch, old, t.candidate, t.checkpoint, t.newWallet, approvers);
    }

    // ───────────── equivocation (Phase 10) ─────────────
    /// @notice Two different heartbeats signed by the same host for the same (epoch, seq)
    ///         prove a clone: the host's bond is slashed (half to the reporter, half burned).
    function reportEquivocation(bytes32 agentId, HB calldata x, bytes calldata sigX, HB calldata y, bytes calldata sigY)
        external
        nonReentrant
    {
        Agent storage a = _agents[agentId];
        if (a.epoch == 0) revert UnknownAgent();
        if (x.host != y.host || x.epoch != y.epoch || x.seq != y.seq) revert NotEquivocation();
        bytes32 dx = digestHeartbeat(agentId, x);
        bytes32 dy = digestHeartbeat(agentId, y);
        if (dx == dy) revert NotEquivocation();
        if (!_isHost(a, x.host)) revert NotHost(x.host);
        if (slashed[agentId][x.host]) revert HostSlashed(x.host);

        bytes memory pk = _hostKey(x.host);
        _verify(pk, sigX, dx, x.host);
        _verify(pk, sigY, dy, x.host);

        uint256 amount = bondOf[agentId][x.host];
        slashed[agentId][x.host] = true;
        bondOf[agentId][x.host] = 0;
        if (amount > 0) {
            uint256 reward = amount / 2;
            (bool ok1, ) = payable(msg.sender).call{value: reward}("");
            (bool ok2, ) = payable(BURN).call{value: amount - reward}("");
            require(ok1 && ok2, "transfer failed");
        }
        emit Equivocation(agentId, x.host, x.epoch, x.seq, msg.sender, amount);
    }

    // ───────────── retire ─────────────
    /// @notice Owner-signed retirement; refunds every remaining bond to its host.
    function retire(bytes32 agentId, uint64 nonce, bytes calldata ownerSig) external nonReentrant {
        Agent storage a = _agent(agentId);
        bytes32 d = digestRetire(agentId, nonce);
        if (ownerSig.length != SIG_LEN || !PQC_VERIFY.pqcVerify(_ownerPubkey[agentId], ownerSig, abi.encodePacked(d))) {
            revert BadSignature(address(0));
        }
        a.retired = true;
        for (uint256 i = 0; i < a.hosts.length; i++) {
            address h = a.hosts[i];
            uint256 b = bondOf[agentId][h];
            if (b > 0) {
                bondOf[agentId][h] = 0;
                (bool ok, ) = payable(h).call{value: b}("");
                if (!ok) bondOf[agentId][h] = b; // keep it claimable on failure
            }
        }
        emit Retired(agentId);
    }

    // ───────────── views ─────────────
    function getAgent(bytes32 agentId) external view returns (AgentView memory v) {
        Agent storage a = _agents[agentId];
        v.exists = a.epoch != 0;
        v.ownerKeyHash = a.ownerKeyHash;
        v.hosts = a.hosts;
        v.threshold = a.threshold;
        v.epoch = a.epoch;
        v.holder = a.holder;
        v.wallet = a.wallet;
        v.checkpoint = a.checkpoint;
        v.leaseBlocks = a.leaseBlocks;
        v.graceBlocks = a.graceBlocks;
        v.epochStartBlock = a.epochStartBlock;
        v.retired = a.retired;
    }

    function ownerPubkey(bytes32 agentId) external view returns (bytes memory) {
        return _ownerPubkey[agentId];
    }
}
