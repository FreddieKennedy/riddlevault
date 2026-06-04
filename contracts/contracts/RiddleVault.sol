// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract RiddleVault {
    struct Vault {
        address creator;
        bytes32 answerHash;
        string riddle;
        string hint;
        uint256 reward;
        address solver;
        bool solved;
        uint256 attempts;
        uint256 createdAt;
    }

    Vault[] public vaults;
    mapping(address => uint256[]) private myVaults;

    function lock(string calldata riddle, string calldata hint, bytes32 answerHash) external payable returns (uint256) {
        require(msg.value > 0, "Reward required");
        uint256 id = vaults.length;
        vaults.push(Vault(msg.sender, answerHash, riddle, hint, msg.value, address(0), false, 0, block.timestamp));
        myVaults[msg.sender].push(id);
        return id;
    }

    function solve(uint256 id, string calldata answer) external {
        Vault storage v = vaults[id];
        require(!v.solved, "Already solved");
        require(v.creator != msg.sender, "Can't solve own");
        v.attempts++;
        require(keccak256(abi.encodePacked(answer)) == v.answerHash, "Wrong answer");
        v.solved = true;
        v.solver = msg.sender;
        payable(msg.sender).transfer(v.reward);
    }

    function getVault(uint256 id) external view returns (address, string memory, string memory, uint256, address, bool, uint256, uint256) {
        Vault storage v = vaults[id];
        return (v.creator, v.riddle, v.hint, v.reward, v.solver, v.solved, v.attempts, v.createdAt);
    }

    function getRecent(uint256 count) external view returns (uint256[] memory ids) {
        uint256 total = vaults.length;
        uint256 n = count > total ? total : count;
        ids = new uint256[](n);
        for (uint256 i = 0; i < n; i++) ids[i] = total - 1 - i;
    }

    function totalVaults() external view returns (uint256) { return vaults.length; }
}
