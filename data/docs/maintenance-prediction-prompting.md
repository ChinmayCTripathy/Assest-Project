# Maintenance Prediction - Prompt Engineering

## Context Strategy
We allow the AI to infer risk based on "Implicit Knowledge" of medical equipment, augmented by specific local conditions.

```text
**Scenario Context (Odisha)**:
- **Climate Context (Indirect Only)**: High heat/humidity DO NOT directly cause indoor failure.
- **Asset Logic**:
  - **Electronics/Critical**: Apply small weather context (workload/power) -> Max 15% impact.
  - **Non-Electronics**: Weather impact = 0%.
  - **Main Drivers**: Age, Last Maintenance, AMC Status, Criticality.
```

## Inference Logic
The prompt explicitly asks the AI to estimate:
1.  **Failure Probability (0-100%)**:
    - **Base**: Age + Last Maintenance + AMC Status.
    - **Modifier**: Environmental stress (Power/Workload) is applied as a small modifier (Max 15%) for sensitive electronics only.
2.  **Days to Failure**: A predictive estimate to help prioritize scheduling.
    - *Example*: An old Ventilator with "No AMC" might get "85% Probability, 12 Days".
    - *Example*: A new MRI with full AMC (despite high heat outside) might get "5% Probability, 365 Days" due to the 15% impact cap.

## Actionable Output
The AI is instructed to provide a **Recommendation**.
- It avoids generic "Service Needed".
- It prefers specific actions: "Inspect cooling fans", "Calibrate sensors", "Check UPS battery health".
