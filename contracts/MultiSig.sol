// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

contract Multisig {

    struct WithdrawalReq{
        address to;
        uint requestId;
        uint amount;
        uint approvals;
        bool status;
        uint timestamp;
        mapping (address => bool) approvedBy;
    }

    event Withdrawal(uint indexed amount, uint indexed timestamp);

    address[] signers;
    WithdrawalReq[] withdrawalReqs;

    uint requestCount;

    constructor(address sig_one, address sig_two, address sig_three) payable {
        signers.push(sig_one);
        signers.push(sig_two);
        signers.push(sig_three);
    }

    event EtherDeposited(address indexed depositor, uint indexed amount, uint indexed timestamp);

    modifier onlySigners() {
        require(msg.sender == signers[0] || msg.sender == signers[1] || msg.sender == signers[2], "You aren't a signer");
        _;
    }

    //No need for a this since we have our receive function
    // function deposit() public payable {
    //     require(msg.value > 0, "You need to send some ether");
    //     emit EtherDeposited(msg.sender, msg.value, block.timestamp);
    
    // }

    function approve(uint requestId) public onlySigners {
        for (uint i = 0; i < withdrawalReqs.length; i++) {
            if (withdrawalReqs[i].requestId == requestId ) {
                require(!withdrawalReqs[i].approvedBy[msg.sender], "Already approved by this signer");
                withdrawalReqs[i].approvedBy[msg.sender] = true;
                withdrawalReqs[i].approvals += 1;
                if(withdrawalReqs[i].approvals >= 2) withdraw(requestId);
                return;
            }
        }
    }

    function createWithdrawalReq(address to, uint amount) public onlySigners {
        require(amount <= address(this).balance, "Not enough balance in the contract");
        WithdrawalReq storage newReq = withdrawalReqs.push();
        newReq.to = to;
        newReq.requestId = requestCount;
        newReq.amount = amount;
        newReq.approvals = 0;
        newReq.status = false;
        newReq.timestamp = block.timestamp;
        requestCount++;
    }

    function withdraw(uint requestId) internal {
        for (uint i = 0; i < withdrawalReqs.length; i++) {
            if (withdrawalReqs[i].requestId == requestId ) {
                require(!withdrawalReqs[i].status, "Already withdrawn");
                withdrawalReqs[i].status = true;
                (bool sent, ) = withdrawalReqs[i].to.call{value: withdrawalReqs[i].amount}("");
                require(sent, "Failed to send Ether"); 
                emit Withdrawal(withdrawalReqs[i].amount, withdrawalReqs[i].timestamp);
                //Types in storage containing (nested) mappings cannot be assigned to
                // withdrawalReqs[i] = withdrawalReqs[withdrawalReqs.length - 1];
                // withdrawalReqs.pop();
                break;
            }
        }
    }

    receive() external payable {
        require(msg.value > 0, "You need to send some ether");
        emit EtherDeposited(msg.sender, msg.value, block.timestamp);
    }
    
    fallback() external{}

 
}
