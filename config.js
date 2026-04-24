/**
 * Portfolio Configuration
 * 
 * To use environment variables in Vercel for this static site:
 * You can set a 'Build Command' in Vercel settings like this:
 * 
 * echo "window.PORTFOLIO_CONFIG = { 
 *   RESUME_URL: '$RESUME_URL', 
 *   GITHUB_URL: '$GITHUB_URL', 
 *   LEETCODE_URL: '$LEETCODE_URL', 
 *   CODEFORCES_URL: '$CODEFORCES_URL', 
 *   EMAIL: '$EMAIL' 
 * };" > config.js
 */

window.PORTFOLIO_CONFIG = {
    RESUME_URL: "#", // Add your resume link here
    GITHUB_URL: "https://github.com/your-username",
    LINKEDIN_URL: "https://www.linkedin.com/in/your-username",
    X_URL: "https://x.com/your-username",
    LEETCODE_URL: "https://leetcode.com/your-username",
    CODEFORCES_URL: "https://codeforces.com/profile/your-username",
    EMAIL: "mailto:your-email@gmail.com",

    // Optional endpoint that returns your current listening song.
    // Expected response can be either:
    // 1) { song: "Track - Artist" }
    // 2) { nowPlaying: { title: "...", artist: "..." } }
    CURRENT_SONG_API_URL: "",
    CURRENT_SONG_POLL_MS: 60000,

    // Optional stats APIs (if empty, fallback data below is used).
    // Suggested response shape: same keys as STATS_FALLBACK.<platform>.
    LEETCODE_STATS_API_URL: "",
    CODEFORCES_STATS_API_URL: "",
    GITHUB_STATS_API_URL: "",

    STATS_FALLBACK: {
        leetcode: {
            profileUrl: "https://leetcode.com/your-username",
            currentRating: 1950,
            rank: 18234,
            knightBadge: "Knight",
            totalQuestions: 742,
            solvedByDifficulty: { easy: 265, medium: 389, hard: 88 },
            ratingHistory: [
                { label: "W1", value: 1780 },
                { label: "W2", value: 1820 },
                { label: "W3", value: 1880 },
                { label: "W4", value: 1950 }
            ],
            recentSubmissions: [
                { problem: "Two Sum", result: "Accepted", date: "2026-04-15" },
                { problem: "LRU Cache", result: "Accepted", date: "2026-04-13" },
                { problem: "Word Break", result: "Accepted", date: "2026-04-12" }
            ]
        },
        codeforces: {
            profileUrl: "https://codeforces.com/profile/your-username",
            currentRating: 1734,
            currentTag: "Expert",
            maxRating: 1832,
            maxTag: "Candidate Master",
            ratingHistory: [
                { label: "R1", value: 1490 },
                { label: "R2", value: 1598 },
                { label: "R3", value: 1680 },
                { label: "R4", value: 1734 }
            ],
            recentContests: [
                { contest: "Codeforces Round #1012", rank: 1243, change: "+62" },
                { contest: "Codeforces Round #1011", rank: 1745, change: "+28" },
                { contest: "Codeforces Round #1010", rank: 3021, change: "-14" }
            ]
        },
        github: {
            profileUrl: "https://github.com/your-username",
            totalRepos: 48,
            totalStars: 132,
            totalCommits: 1846,
            totalPRs: 63,
            contributionHistory: [
                { label: "Jan", value: 81 },
                { label: "Feb", value: 74 },
                { label: "Mar", value: 102 },
                { label: "Apr", value: 96 }
            ],
            recentRepos: [
                { repo: "portfolio", commits: 43, updated: "2026-04-16" },
                { repo: "mcp-utils", commits: 27, updated: "2026-04-10" },
                { repo: "cp-tracker", commits: 35, updated: "2026-04-08" }
            ]
        }
    }
};
