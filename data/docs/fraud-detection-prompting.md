# Fraud Detection - Prompt Engineering

## Signal-Specific Instructions
The prompt is engineered to act as a forensic auditor. It is explicitly told to watch for specific signals:

1.  **"Unknown Users"**:
    - *Instruction*: "Look for actions by 'unknown@osmcl.com' or IDs not in the valid user list."
    - *Reasoning*: Detects potential unauthorized access or compromised accounts.

2.  **"Rapid Fire" Logs**:
    - *Instruction*: "Multiple logs within seconds by the same user."
    - *Reasoning*: Detects script injection or attempts to flood logs to hide specific entries.

3.  **Contextual Reasoning**:
    - The prompt includes "Odisha Context" to filter *false positives*.
    - *Example*: "Cyclone relief triggers emergency procurement." -> The AI will NOT flag a high-value PO if the content mentions "Cyclone Relief" or "Flood".

## Hallucination Prevention
- The Prompt explicitly restricts the AI to the provided JSON lines.
- The `generateJSON` wrapper ensures strict adherence to the schema, reducing free-form "creative" writing.
