# Use the official Lean 4 image
FROM leanprover/lean4:stable

# Install Mathlib, the standard library of formalized mathematics
RUN lean --version
RUN elan toolchain install stable
RUN elan default stable
RUN lake new math_project
WORKDIR /math_project
RUN lake update
RUN lake build

# Set up a working directory for proofs
WORKDIR /proof_sandbox
COPY . .

CMD ["/bin/bash"]