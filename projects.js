// To add a project, copy one object below and fill it in. The page builds itself from this list.
window.PROJECTS = [
  {
    title: "Portfolio Risk Dashboard",
    category: "Finance tech",
    tagline: "Bank-style market risk analytics for any stock portfolio",
    image: "assets/var-dashboard.png",
    description:
      "Interactive web app that measures a portfolio's downside risk three ways (historical, parametric and Monte Carlo Value at Risk), plus Expected Shortfall, scenario stress tests for 2008, COVID and the 2022 rate shock, and a rolling VaR backtest validated with the Kupiec test, the same idea regulators use to judge banks' risk models.",
    highlights: [
      "20,000-path Monte Carlo simulation on correlated asset returns",
      "Backtest with no look-ahead bias and a statistical pass/fail verdict",
      "Live market data with an offline fallback, 12 unit tests and CI",
    ],
    tags: ["Python", "pandas", "NumPy", "SciPy", "Streamlit", "Plotly", "GitHub Actions"],
    repo: "https://github.com/fatinewanees-tech/portfolio-risk-dashboard",
    demo: "",
  },
  {
    title: "Login Threat Detector",
    category: "Cybersecurity",
    tagline: "Finds brute force and account takeover in server login logs",
    image: "assets/threat-detector.png",
    description:
      "Python command-line tool that reads SSH login logs and flags the attacks a SOC analyst checks first: brute force, password spraying, a successful login right after repeated failures, and off-hours access. Every alert carries a severity and its MITRE ATT&CK technique, with console, JSON and HTML reports.",
    highlights: [
      "Sliding-window detection rules with tunable thresholds",
      "Caught all 4 attacks planted in a day of realistic traffic, with no false alarms",
      "Standard library only, 11 unit tests and CI",
    ],
    tags: ["Python", "Log analysis", "MITRE ATT&CK", "pytest", "GitHub Actions"],
    repo: "https://github.com/fatinewanees-tech/login-threat-detector",
    demo: "",
  },
];
