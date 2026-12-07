// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title SecurePortfolio (GoStudyPortfolio)
 * @notice Decentralized, privacy-preserving portfolio and credential registry on zkSync Era Sepolia.
 * @dev Stores only IPFS CIDs, Keccak-256 hashes of AES-256-GCM encrypted archives, versions, and access control lists.
 */
contract SecurePortfolio {
    // =========================================================================
    // DATA STRUCTURES
    // =========================================================================

    struct PortfolioVersion {
        string ipfsCID;
        bytes32 portfolioHash;
        uint256 timestamp;
        uint256 version;
    }

    struct Portfolio {
        string ipfsCID;
        bytes32 portfolioHash;
        uint256 createdAt;
        uint256 updatedAt;
        uint256 version;
        bool exists;
    }

    // =========================================================================
    // STATE VARIABLES
    // =========================================================================

    address public owner;
    bool public paused;

    // Role mapping for Blockchain Administrators
    mapping(address => bool) public admins;

    // Candidate address => Current active Portfolio metadata
    mapping(address => Portfolio) private portfolios;

    // Candidate address => Historical versions of their Portfolio
    mapping(address => PortfolioVersion[]) private portfolioHistory;

    // Candidate address => Recruiter address => Authorization status
    mapping(address => mapping(address => bool)) private authorizedRecruiters;

    // =========================================================================
    // EVENTS
    // =========================================================================

    event PortfolioCreated(
        address indexed candidate,
        string ipfsCID,
        bytes32 portfolioHash,
        uint256 version,
        uint256 timestamp
    );

    event PortfolioUpdated(
        address indexed candidate,
        string ipfsCID,
        bytes32 portfolioHash,
        uint256 version,
        uint256 timestamp
    );

    event RecruiterAuthorized(
        address indexed candidate,
        address indexed recruiter,
        uint256 timestamp
    );

    event RecruiterRevoked(
        address indexed candidate,
        address indexed recruiter,
        uint256 timestamp
    );

    event PortfolioVerified(
        address indexed candidate,
        address indexed verifier,
        bytes32 checkedHash,
        bool isValid,
        uint256 timestamp
    );

    event AdminRoleGranted(address indexed account, address indexed grantedBy);
    event AdminRoleRevoked(address indexed account, address indexed revokedBy);
    event ContractPaused(address indexed admin, uint256 timestamp);
    event ContractUnpaused(address indexed admin, uint256 timestamp);

    // =========================================================================
    // MODIFIERS
    // =========================================================================

    modifier onlyOwner() {
        require(msg.sender == owner, "Caller is not the contract owner");
        _;
    }

    modifier onlyAdmin() {
        require(admins[msg.sender] || msg.sender == owner, "Caller is not an administrator");
        _;
    }

    modifier whenNotPaused() {
        require(!paused, "Contract is currently paused");
        _;
    }

    modifier portfolioExists(address _candidate) {
        require(portfolios[_candidate].exists, "Portfolio not found");
        _;
    }

    // =========================================================================
    // CONSTRUCTOR
    // =========================================================================

    constructor() {
        owner = msg.sender;
        admins[msg.sender] = true;
        paused = false;
        emit AdminRoleGranted(msg.sender, msg.sender);
    }

    // =========================================================================
    // BLOCKCHAIN ADMINISTRATOR FUNCTIONS
    // =========================================================================

    /**
     * @notice Grants administrator privileges to another technical operator.
     */
    function grantAdminRole(address _newAdmin) external onlyOwner {
        require(_newAdmin != address(0), "Invalid admin address");
        require(!admins[_newAdmin], "Address is already an admin");
        admins[_newAdmin] = true;
        emit AdminRoleGranted(_newAdmin, msg.sender);
    }

    /**
     * @notice Revokes administrator privileges from an operator.
     */
    function revokeAdminRole(address _admin) external onlyOwner {
        require(_admin != owner, "Cannot revoke owner admin privileges");
        require(admins[_admin], "Address is not an admin");
        admins[_admin] = false;
        emit AdminRoleRevoked(_admin, msg.sender);
    }

    /**
     * @notice Emergency circuit breaker to pause state-changing operations.
     */
    function pauseContract() external onlyAdmin {
        require(!paused, "Contract is already paused");
        paused = true;
        emit ContractPaused(msg.sender, block.timestamp);
    }

    /**
     * @notice Resumes normal contract operations after a pause.
     */
    function unpauseContract() external onlyAdmin {
        require(paused, "Contract is not paused");
        paused = false;
        emit ContractUnpaused(msg.sender, block.timestamp);
    }

    // =========================================================================
    // CANDIDATE FUNCTIONS (PORTFOLIO & ACCESS GOVERNANCE)
    // =========================================================================

    /**
     * @notice Creates a new portfolio or updates an existing one with a new version.
     * @param _ipfsCID Content Identifier of the AES-256-GCM encrypted dossier on IPFS.
     * @param _portfolioHash Keccak-256 hash of the exact encrypted binary file.
     */
    function createPortfolio(
        string calldata _ipfsCID,
        bytes32 _portfolioHash
    ) external whenNotPaused {
        require(bytes(_ipfsCID).length > 0, "IPFS CID cannot be empty");
        require(_portfolioHash != bytes32(0), "Portfolio hash cannot be zero");

        Portfolio storage userPortfolio = portfolios[msg.sender];

        if (!userPortfolio.exists) {
            userPortfolio.ipfsCID = _ipfsCID;
            userPortfolio.portfolioHash = _portfolioHash;
            userPortfolio.createdAt = block.timestamp;
            userPortfolio.updatedAt = block.timestamp;
            userPortfolio.version = 1;
            userPortfolio.exists = true;

            portfolioHistory[msg.sender].push(
                PortfolioVersion({
                    ipfsCID: _ipfsCID,
                    portfolioHash: _portfolioHash,
                    timestamp: block.timestamp,
                    version: 1
                })
            );

            emit PortfolioCreated(
                msg.sender,
                _ipfsCID,
                _portfolioHash,
                1,
                block.timestamp
            );
        } else {
            uint256 nextVersion = userPortfolio.version + 1;
            userPortfolio.ipfsCID = _ipfsCID;
            userPortfolio.portfolioHash = _portfolioHash;
            userPortfolio.updatedAt = block.timestamp;
            userPortfolio.version = nextVersion;

            portfolioHistory[msg.sender].push(
                PortfolioVersion({
                    ipfsCID: _ipfsCID,
                    portfolioHash: _portfolioHash,
                    timestamp: block.timestamp,
                    version: nextVersion
                })
            );

            emit PortfolioUpdated(
                msg.sender,
                _ipfsCID,
                _portfolioHash,
                nextVersion,
                block.timestamp
            );
        }
    }

    /**
     * @notice Authorizes a recruiter wallet address to view the caller's portfolio metadata.
     */
    function authorizeRecruiter(address _recruiter)
        external
        whenNotPaused
        portfolioExists(msg.sender)
    {
        require(_recruiter != address(0), "Invalid recruiter address");
        require(_recruiter != msg.sender, "Candidate already has self-access");
        require(!authorizedRecruiters[msg.sender][_recruiter], "Recruiter already authorized");

        authorizedRecruiters[msg.sender][_recruiter] = true;
        emit RecruiterAuthorized(msg.sender, _recruiter, block.timestamp);
    }

    /**
     * @notice Revokes a previously authorized recruiter's access immediately.
     */
    function revokeRecruiter(address _recruiter)
        external
        whenNotPaused
        portfolioExists(msg.sender)
    {
        require(authorizedRecruiters[msg.sender][_recruiter], "Recruiter is not authorized");

        authorizedRecruiters[msg.sender][_recruiter] = false;
        emit RecruiterRevoked(msg.sender, _recruiter, block.timestamp);
    }

    // =========================================================================
    // RECRUITER & PUBLIC VERIFICATION FUNCTIONS
    // =========================================================================

    /**
     * @notice Checks whether a recruiter is authorized to access a candidate's portfolio.
     */
    function isRecruiterAuthorized(address _candidate, address _recruiter)
        external
        view
        returns (bool)
    {
        return authorizedRecruiters[_candidate][_recruiter];
    }

    /**
     * @notice Retrieves the active portfolio metadata for the candidate or an authorized recruiter.
     */
    function getPortfolio(address _candidate)
        external
        view
        portfolioExists(_candidate)
        returns (
            string memory ipfsCID,
            bytes32 portfolioHash,
            uint256 createdAt,
            uint256 updatedAt,
            uint256 version
        )
    {
        require(
            msg.sender == _candidate || authorizedRecruiters[_candidate][msg.sender],
            "Recruiter not authorized"
        );

        Portfolio storage p = portfolios[_candidate];
        return (p.ipfsCID, p.portfolioHash, p.createdAt, p.updatedAt, p.version);
    }

    /**
     * @notice Retrieves the complete version history of a portfolio for authorized viewers.
     */
    function getPortfolioHistory(address _candidate)
        external
        view
        portfolioExists(_candidate)
        returns (PortfolioVersion[] memory)
    {
        require(
            msg.sender == _candidate || authorizedRecruiters[_candidate][msg.sender],
            "Recruiter not authorized"
        );

        return portfolioHistory[_candidate];
    }

    /**
     * @notice Gas-free view function to verify if a locally computed Keccak-256 hash matches on-chain.
     */
    function isPortfolioHashValid(address _candidate, bytes32 _hash)
        external
        view
        portfolioExists(_candidate)
        returns (bool)
    {
        return portfolios[_candidate].portfolioHash == _hash;
    }

    /**
     * @notice Audits and records a verification attempt on-chain via an event log.
     */
    function verifyPortfolio(address _candidate, bytes32 _hash)
        external
        whenNotPaused
        portfolioExists(_candidate)
        returns (bool)
    {
        bool isValid = (portfolios[_candidate].portfolioHash == _hash);
        emit PortfolioVerified(_candidate, msg.sender, _hash, isValid, block.timestamp);
        return isValid;
    }

    /**
     * @notice Returns non-sensitive existence and current version status for the Verification Dashboard.
     */
    function getPortfolioPublicInfo(address _candidate)
        external
        view
        returns (
            bool exists,
            uint256 version,
            uint256 updatedAt
        )
    {
        Portfolio storage p = portfolios[_candidate];
        return (p.exists, p.version, p.updatedAt);
    }
}