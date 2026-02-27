// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import './MultiSig.sol';

contract MultisigFactory {
    address[] public multisigWallets;

    event MultisigDeployed(address indexed multisig, address indexed deployer);

    function createMultisig(address sig_one, address sig_two, address sig_three) public payable {
        Multisig newMultisig = new Multisig(sig_one, sig_two, sig_three);
        multisigWallets.push(address(newMultisig));

        emit MultisigDeployed(address(newMultisig), msg.sender);
    }
}