# ====================================================================
# STAGE 1: The "Builder" - Installs all dependencies and copies code.
# ====================================================================
FROM node:20-alpine AS builder

# Install Python + C/C++ toolchain for node-gyp native modules
RUN apk add --no-cache \
      python3 \
      make \
      g++ \
      gcc \
      musl-dev

# Set the working directory in the builder stage
WORKDIR /usr/src/app

# Copy the dependency manifests
COPY package*.json ./

# Install all dependencies (including devDependencies) reliably using npm ci
RUN npm ci

# Copy the rest of your application source code
COPY . .

# (Optional) If you have a build step (e.g., for TypeScript), it would go here:
# RUN npm run build

# ======================================================================
# STAGE 2: The "Production" Image - A minimal, secure image to run the app.
# ======================================================================
FROM node:20-alpine

# Set the working directory for the final image
WORKDIR /usr/src/app

# Create a dedicated, non-root user and group for security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# --- Copy ONLY the necessary files from the "builder" stage ---
# 1. Copy the production node_modules
COPY --from=builder /usr/src/app/node_modules ./node_modules
# 2. Copy the rest of the application code
COPY --from=builder /usr/src/app/. .

# Give ownership of the files to the non-root user
RUN chown -R appuser:appgroup .

# Switch to the non-root user
USER appuser

# Expose the port your app runs on
EXPOSE 5000

# The command to start the app
CMD [ "node", "src/app.js" ]
