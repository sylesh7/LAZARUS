// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

/// @notice TESTS ONLY. Same signature and 4-value return shape as the live 0x0A02.
contract MockPqcKeyStatus {
    struct Rec { bool registered; bool proven; bytes pubkey; }
    mapping(address => Rec) internal _r;

    function setKey(address account, bytes calldata pubkey, bool proven) external {
        _r[account] = Rec(true, proven, pubkey);
    }

    function clearKey(address account) external {
        delete _r[account];
    }

    function pqcKeyStatus(address account) external view returns (bool, uint8, bytes memory, bool) {
        Rec storage x = _r[account];
        return (x.registered, x.registered ? uint8(1) : uint8(0), x.pubkey, x.proven);
    }
}
