import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { anyValue } from "@nomicfoundation/hardhat-chai-matchers/withArgs";
import { expect } from "chai";
import { ethers } from "hardhat";

describe("Multisig", function () {
  // We define a fixture to reuse the same setup in every test.
  async function deployMultisigFixture() {
    const [owner, signer1, signer2, signer3, recipient, nonSigner] = await ethers.getSigners();

    const Multisig = await ethers.getContractFactory("Multisig");
    // Deploy with the 3 signers
    const multisig = await Multisig.deploy(signer1.address, signer2.address, signer3.address);

    return { multisig, owner, signer1, signer2, signer3, recipient, nonSigner };
  }

  describe("Deployment & Deposits", function () {
    it("Should accept ether deposits", async function () {
      const { multisig, owner } = await loadFixture(deployMultisigFixture);
      const amount = ethers.parseEther("1.0");

      await expect(owner.sendTransaction({ to: multisig.target, value: amount }))
        .to.emit(multisig, "EtherDeposited")
        .withArgs(anyValue, amount, anyValue);

      expect(await ethers.provider.getBalance(multisig.target)).to.equal(amount);
    });
  });

  describe("Withdrawal Requests", function () {
    it("Should allow a signer to create a withdrawal request", async function () {
      const { multisig, signer1, recipient } = await loadFixture(deployMultisigFixture);
      const depositAmount = ethers.parseEther("2.0");
      await signer1.sendTransaction({ to: multisig.target, value: depositAmount });

      const withdrawAmount = ethers.parseEther("1.0");
      await expect(multisig.connect(signer1).createWithdrawalReq(recipient.address, withdrawAmount))
        .not.to.be.reverted;
    });

    it("Should revert if non-signer tries to create a request", async function () {
      const { multisig, nonSigner, recipient } = await loadFixture(deployMultisigFixture);
      const amount = ethers.parseEther("1.0");
      
      await expect(multisig.connect(nonSigner).createWithdrawalReq(recipient.address, amount))
        .to.be.revertedWith("You aren't a signer");
    });

    it("Should revert if amount exceeds contract balance", async function () {
      const { multisig, signer1, recipient } = await loadFixture(deployMultisigFixture);
      const amount = ethers.parseEther("1.0");
      
      // No deposit made, so balance is 0
      await expect(multisig.connect(signer1).createWithdrawalReq(recipient.address, amount))
        .to.be.revertedWith("Not enough balance in the contract");
    });
  });

  describe("Approvals and Execution", function () {
    it("Should execute withdrawal automatically after 2 approvals", async function () {
      const { multisig, signer1, signer2, recipient } = await loadFixture(deployMultisigFixture);
      const depositAmount = ethers.parseEther("2.0");
      await signer1.sendTransaction({ to: multisig.target, value: depositAmount });
      const withdrawAmount = ethers.parseEther("1.0");

      // Create request (ID 0)
      await multisig.connect(signer1).createWithdrawalReq(recipient.address, withdrawAmount);
      
      // First approval
      await multisig.connect(signer1).approve(0);

      // Second approval triggers withdrawal
      await expect(multisig.connect(signer2).approve(0))
        .to.emit(multisig, "Withdrawal")
        .withArgs(withdrawAmount, anyValue);
        
      // Check recipient received funds
      const recipientBalance = await ethers.provider.getBalance(recipient.address);
      // Note: recipient started with 10000 ETH (default hardhat balance), so we check change or just > 10000
      expect(await ethers.provider.getBalance(multisig.target)).to.equal(depositAmount - withdrawAmount);
    });

    it("Should not execute withdrawal with only one approval", async function () {
      const { multisig, signer1, recipient } = await loadFixture(deployMultisigFixture);
      const depositAmount = ethers.parseEther("2.0");
      await signer1.sendTransaction({ to: multisig.target, value: depositAmount });
      const withdrawAmount = ethers.parseEther("1.0");

      // Create request (ID 0)
      await multisig.connect(signer1).createWithdrawalReq(recipient.address, withdrawAmount);

      // First and only approval from one signer should not trigger withdrawal
      await expect(multisig.connect(signer1).approve(0)).to.not.emit(multisig, "Withdrawal");

      // Check that the contract balance has not changed
      expect(await ethers.provider.getBalance(multisig.target)).to.equal(depositAmount);
    });
  });
});
