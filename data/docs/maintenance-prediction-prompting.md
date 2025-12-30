# Maintenance Prediction - Prompt Engineering

## Context Strategy
We allow the AI to infer risk based on "Implicit Knowledge" of medical equipment, augmented by specific local conditions.

```text
**Scenario Context (Odisha)**:
- Climate: High humidity & heat (corrosion risk).
- Monsoon: Voltage fluctuations.
- Usage: High patient load in District hospitals.
```

## Inference Logic
The prompt explicitly asks the AI to estimate:
1.  **Failure Probability (0-100%)**: Based on asset age + category + environmental stress.
2.  **Days to Failure**: A predictive estimate to help prioritize scheduling.
    - *Example*: An old Ventilator in a humid ward might get "85% Probability, 12 Days".
    - *Example*: A new MRI with full AMC might get "5% Probability, 365 Days".

## Actionable Output
The AI is instructed to provide a **Recommendation**.
- It avoids generic "Service Needed".
- It prefers specific actions: "Inspect cooling fans", "Calibrate sensors", "Check UPS battery health".
