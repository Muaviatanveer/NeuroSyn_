flowchart TD
    A[User Prompt] --> B[Process Prompt]

    B --> C[Sanity Governor Check]
    C -->|Rejected| C1[Return Blocked Response]
    C -->|Approved| D[Emotion Engine Intent Analysis]

    D --> E[Select Cognitive Strategy]

    E -->|FAST_PATH| F[Fast Path Execution]
    E -->|DEEP_CYCLE| G[Apeiron Graph Execution]
    E -->|PRA| H[Hybrid PRA Execution]
    E -->|METACOGNITIVE_FORGING| I[Metacognitive Forging]

    %% FAST PATH
    F --> F1[Analytical Thinker]
    F1 -->|Success| Z[Send Final Response]
    F1 -->|Escalate| H

    %% DEEP CYCLE
    G --> G1[Generate Task Graph]
    G1 --> G2[Execute Graph Nodes]
    G2 --> G3[Synthesize Results]
    G3 --> R[Reformat If Needed]
    R --> Z

    %% PRA
    H --> H1[Spawn Parallel Realities]
    H1 --> H2[Parallel Agent Thinking]
    H2 --> H3[Critic and Confidence Scoring]
    H3 --> H4[Prune Realities]
    H4 -->|More Rounds| H2
    H4 -->|Finalists| H5[Final Synthesis]
    H5 --> R

    %% METACOGNITIVE FORGING
    I --> I1[Context Engineering]
    I1 --> I2[Blueprint Design]
    I2 -->|No Blueprint| H
    I2 --> I3[Execute Cognitive Substrates]
    I3 --> I4[Translate Abstract Result]
    I4 --> R

    %% FINAL
    Z --> M[Save Cognitive Trace]
    M --> N[End]
