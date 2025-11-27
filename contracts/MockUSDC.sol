// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MockUSDC
 * @dev A mock USDC token for testing purposes
 * @notice This contract implements a basic ERC20 token with minting capabilities
 */
contract MockUSDC is ERC20, Ownable {
    uint8 private _decimals;
    bool public publicMintEnabled;

    event PublicMintToggled(bool enabled);
    event BatchMint(
        address indexed minter,
        address[] recipients,
        uint256[] amounts
    );
    event TokensMinted(address indexed to, uint256 amount);

    /**
     * @dev Constructor that initializes the token
     * @param name The name of the token
     * @param symbol The symbol of the token
     * @param decimals_ The number of decimals for the token
     * @param initialSupply The initial supply of tokens
     * @param enablePublicMint Whether public minting is enabled
     */
    constructor(
        string memory name,
        string memory symbol,
        uint8 decimals_,
        uint256 initialSupply,
        bool enablePublicMint
    ) ERC20(name, symbol) Ownable(msg.sender) {
        _decimals = decimals_;
        publicMintEnabled = enablePublicMint;

        if (initialSupply > 0) {
            _mint(msg.sender, initialSupply);
            emit TokensMinted(msg.sender, initialSupply);
        }
    }

    /**
     * @dev Returns the number of decimals used to get its user representation
     * @return The number of decimals
     */
    function decimals() public view virtual override returns (uint8) {
        return _decimals;
    }

    /**
     * @dev Toggles public minting on/off
     * @param enabled Whether to enable or disable public minting
     */
    function togglePublicMint(bool enabled) external onlyOwner {
        publicMintEnabled = enabled;
        emit PublicMintToggled(enabled);
    }

    /**
     * @dev Mints tokens to a specified address
     * @param to The address to mint tokens to
     * @param amount The amount of tokens to mint
     */
    function mint(address to, uint256 amount) external {
        require(
            publicMintEnabled || msg.sender == owner(),
            "MockUSDC: Public minting is disabled"
        );
        _mint(to, amount);
        emit TokensMinted(to, amount);
    }

    /**
     * @dev Batch mints tokens to multiple addresses
     * @param recipients Array of addresses to mint tokens to
     * @param amounts Array of amounts to mint to each address
     */
    function batchMint(
        address[] calldata recipients,
        uint256[] calldata amounts
    ) external {
        require(
            publicMintEnabled || msg.sender == owner(),
            "MockUSDC: Public minting is disabled"
        );
        require(
            recipients.length == amounts.length,
            "MockUSDC: Arrays length mismatch"
        );
        require(recipients.length > 0, "MockUSDC: Empty arrays");

        for (uint256 i = 0; i < recipients.length; i++) {
            _mint(recipients[i], amounts[i]);
            emit TokensMinted(recipients[i], amounts[i]);
        }

        emit BatchMint(msg.sender, recipients, amounts);
    }

    /**
     * @dev Transfers tokens from one address to another
     * @param to The address to transfer tokens to
     * @param amount The amount of tokens to transfer
     * @return A boolean value indicating whether the operation succeeded
     */
    function transfer(
        address to,
        uint256 amount
    ) public virtual override returns (bool) {
        address owner = _msgSender();
        _transfer(owner, to, amount);
        return true;
    }

    /**
     * @dev Transfers tokens from one address to another using allowance
     * @param from The address to transfer tokens from
     * @param to The address to transfer tokens to
     * @param amount The amount of tokens to transfer
     * @return A boolean value indicating whether the operation succeeded
     */
    function transferFrom(
        address from,
        address to,
        uint256 amount
    ) public virtual override returns (bool) {
        address spender = _msgSender();
        _spendAllowance(from, spender, amount);
        _transfer(from, to, amount);
        return true;
    }

    /**
     * @dev Burns tokens from the caller's account
     * @param amount The amount of tokens to burn
     */
    function burn(uint256 amount) external {
        _burn(msg.sender, amount);
    }

    /**
     * @dev Burns tokens from a specified account (requires allowance)
     * @param from The account to burn tokens from
     * @param amount The amount of tokens to burn
     */
    function burnFrom(address from, uint256 amount) external {
        _spendAllowance(from, msg.sender, amount);
        _burn(from, amount);
    }

    /**
     * @dev Batch transfers tokens to multiple addresses
     * @param recipients Array of addresses to transfer tokens to
     * @param amounts Array of amounts to transfer to each address
     */
    function batchTransfer(
        address[] calldata recipients,
        uint256[] calldata amounts
    ) external {
        require(
            recipients.length == amounts.length,
            "MockUSDC: Arrays length mismatch"
        );
        require(recipients.length > 0, "MockUSDC: Empty arrays");

        address owner = _msgSender();
        for (uint256 i = 0; i < recipients.length; i++) {
            _transfer(owner, recipients[i], amounts[i]);
        }
    }

    /**
     * @dev Returns the total supply of tokens
     * @return The total supply
     */
    function totalSupply() public view virtual override returns (uint256) {
        return super.totalSupply();
    }

    /**
     * @dev Returns the balance of tokens for a given account
     * @param account The account to query
     * @return The balance of the account
     */
    function balanceOf(
        address account
    ) public view virtual override returns (uint256) {
        return super.balanceOf(account);
    }

    /**
     * @dev Returns the allowance that one account has given to another
     * @param owner The account that owns the tokens
     * @param spender The account that can spend the tokens
     * @return The allowance amount
     */
    function allowance(
        address owner,
        address spender
    ) public view virtual override returns (uint256) {
        return super.allowance(owner, spender);
    }

    /**
     * @dev Approves a spender to spend tokens on behalf of the caller
     * @param spender The account to approve
     * @param amount The amount to approve
     * @return A boolean value indicating whether the operation succeeded
     */
    function approve(
        address spender,
        uint256 amount
    ) public virtual override returns (bool) {
        address owner = _msgSender();
        _approve(owner, spender, amount);
        return true;
    }
}
