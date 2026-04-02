# Regex → Minimized DFA Conversion Simulator

An interactive, high-complexity web application designed for the Theory of Computation course. This project simulates the complete conversion pipeline from a Regular Expression (Regex) to a Minimized Deterministic Finite Automaton (DFA), featuring step-by-step visualizations and analysis.

## Features

- **Complete Conversion Pipeline:**
  1. **Regex Parsing:** A recursive descent parser builds an Abstract Syntax Tree (AST) representing the structure and precedence of the regular expression.
  2. **Thompson's Construction (ε-NFA):** Converts the AST into an Epsilon-Nondeterministic Finite Automaton (ε-NFA).
  3. **Subset Construction (DFA):** Converts the ε-NFA into an equivalent Deterministic Finite Automaton (DFA) using the powerset construction algorithm.
  4. **Hopcroft's Minimization (Min-DFA):** Reduces the DFA to its minimal form using partition refinement.
- **Interactive Visualizations:** Physics-based, interactive graph rendering for every stage using `vis-network`. Supports dragging, panning, smooth animations, and a dedicated scroll-zoom toggle.
- **Transition Tables:** Automatically generated state transition tables for the ε-NFA, DFA, and Minimized DFA stages.
- **String Tester:** An animated string testing module that traces the path of an input string through the Minimized DFA step-by-step, indicating acceptance or rejection.
- **Algorithm Explanations:** Real-time theoretical context and rules provided for each conversion step.
- **Conversion Statistics:** Displays state reduction metrics to highlight the effectiveness of the minimization algorithm.
- **Premium UI:** A modern, fully responsive light theme with glassmorphism effects, designed for readability and aesthetic appeal.

## Supported Regex Syntax

*   **Variables:** Any alphanumeric character (`a-z`, `A-Z`, `0-9`)
*   **Concatenation:** Implicit (e.g., `ab` is parsed as `a` concatenated with `b`)
*   **Union:** `|` (e.g., `a|b`)
*   **Kleene Star:** `*` (zero or more repetitions, e.g., `a*`)
*   **Plus:** `+` (one or more repetitions, e.g., `a+`)
*   **Optional:** `?` (zero or one occurrence, e.g., `a?`)
*   **Grouping:** `()` (e.g., `(a|b)*abb`)

## How to Run

This project is a single-page web application (SPA) with no complex build steps required.

1.  **Clone or Download** the project files to a local directory.
2.  **Start a local Web Server** in the project directory. For example, if you have Python installed, run:
    ```bash
    python -m http.server 3000
    ```
3.  **Open your Browser** and navigate to `http://localhost:3000`.

*Note: A local server is recommended over just opening the HTML file directly (`file://` protocol) to ensure standard browser security policies don't interfere with script loading or advanced features.*

## Included Projects Files
*   `index.html`: The main structural entry point of the app.
*   `styles.css`: The complete stylesheet containing the modern light theme.
*   `app.js`: Contains all the application logic, parsing algorithms, automata constructions, and UI interactions.

## Dependencies

*   **Vis-Network:** Loaded via CDN in `index.html` for rendering the interactive automata graphs. No local installation needed.
