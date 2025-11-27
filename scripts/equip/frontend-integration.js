// React + ethers.js 集成示例

import { ethers } from 'ethers';
import EquipmentNFTABI from './abis/EquipmentNFT.json';

const EQUIPMENT_NFT_ADDRESS = process.env.REACT_APP_EQUIPMENT_NFT_ADDRESS;

// 连接合约
export const getEquipmentNFTContract = (signerOrProvider) => {
    return new ethers.Contract(
        EQUIPMENT_NFT_ADDRESS,
        EquipmentNFTABI,
        signerOrProvider
    );
};

// 获取设备列表
export const getCompanyEquipments = async (companyAddress, page = 0, pageSize = 10) => {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const contract = getEquipmentNFTContract(provider);

    const [equipmentIds, total] = await contract.getCompanyEquipments(
        companyAddress,
        page * pageSize,
        pageSize
    );

    // 获取每个设备的详细信息
    const equipments = await Promise.all(
        equipmentIds.map(async (id) => {
            const details = await contract.getEquipmentDetails(id);
            return {
                id: id.toString(),
                name: details.name,
                category: details.category,
                totalValue: ethers.formatUnits(details.totalValue, 6),
                fundedAmount: ethers.formatUnits(details.fundedAmount, 6),
                status: ['PENDING', 'FUNDED', 'PURCHASED', 'RENTED', 'MAINTENANCE', 'RETIRED'][details.status],
                annualRent: ethers.formatUnits(details.annualRent, 6),
                expectedAPY: Number(details.expectedAPY) / 100,
            };
        })
    );

    return {
        equipments,
        total: Number(total),
        page,
        pageSize,
        totalPages: Math.ceil(Number(total) / pageSize)
    };
};

// 投资设备
export const investInEquipment = async (equipmentId, amount) => {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    const contract = getEquipmentNFTContract(signer);

    const investorAddress = await signer.getAddress();
    const amountInWei = ethers.parseUnits(amount.toString(), 6);

    const tx = await contract.fundEquipment(
        equipmentId,
        investorAddress,
        amountInWei
    );

    const receipt = await tx.wait();
    return receipt;
};

// 获取投资者设备列表
export const getInvestorEquipments = async (investorAddress) => {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const contract = getEquipmentNFTContract(provider);

    const [equipmentIds] = await contract.getInvestorEquipments(
        investorAddress,
        0,
        100
    );

    const investments = await Promise.all(
        equipmentIds.map(async (id) => {
            const details = await contract.getEquipmentDetails(id);
            const investorInfo = await contract.getInvestorInfo(id, investorAddress);

            return {
                equipmentId: id.toString(),
                equipmentName: details.name,
                investedAmount: ethers.formatUnits(investorInfo.investedAmount, 6),
                totalValue: ethers.formatUnits(details.totalValue, 6),
                sharePercentage: (Number(investorInfo.investedAmount) / Number(details.totalValue) * 100).toFixed(2),
                expectedYearlyReturn: ethers.formatUnits(
                    details.annualRent * investorInfo.investedAmount / details.totalValue,
                    6
                ),
            };
        })
    );

    return investments;
};

// 获取平台统计
export const getPlatformStats = async () => {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const contract = getEquipmentNFTContract(provider);

    const stats = await contract.getPlatformStats();

    return {
        totalEquipments: Number(stats.totalEquipments),
        totalValue: ethers.formatUnits(stats.totalValue, 6),
        totalFunded: ethers.formatUnits(stats.totalFunded, 6),
        rentedCount: Number(stats.rentedCount),
        fundingRate: (Number(stats.fundingRate) / 100).toFixed(2),
    };
};