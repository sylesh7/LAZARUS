// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.24;

/// @notice TESTS ONLY. A local EVM cannot verify ML-DSA, so the test suite
/// allow-lists exact (pubkey, signature, message) triples. The real
/// cryptography is exercised live on Diana in Phase 11.
contract MockPqcVerify {
    mapping(bytes32 => bool) public allowed;

    function allow(bytes calldata pubkey, bytes calldata signature, bytes calldata message) external {
        allowed[keccak256(abi.encode(pubkey, signature, message))] = true;
    }

    function pqcVerify(bytes calldata pubkey, bytes calldata signature, bytes calldata message)
        external
        view
        returns (bool)
    {
        return allowed[keccak256(abi.encode(pubkey, signature, message))];
    }
}
