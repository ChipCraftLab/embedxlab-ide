# ==============================================================================
# EmbedXLab IDE — Production Multi-Arch Docker Container
# Supports: ARM Cortex-M (Mbed OS CE), Arduino (AVR), ESP32, RP2040, Python
# ==============================================================================

FROM ubuntu:22.04 AS base

ENV DEBIAN_FRONTEND=noninteractive
ENV TZ=Etc/UTC

# 1. Install System Dependencies, Python & Native ARM Toolchain
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    git \
    wget \
    tar \
    unzip \
    build-essential \
    cmake \
    ninja-build \
    gcc-arm-none-eabi \
    libnewlib-arm-none-eabi \
    gdb-multiarch \
    python3 \
    python3-pip \
    python3-setuptools \
    libusb-1.0-0 \
    && rm -rf /var/lib/apt/lists/*

# Symlink arm-none-eabi-gdb if gdb-multiarch is present
RUN if [ ! -f /usr/bin/arm-none-eabi-gdb ] && [ -f /usr/bin/gdb-multiarch ]; then \
        ln -s /usr/bin/gdb-multiarch /usr/bin/arm-none-eabi-gdb; \
    fi

# 2. Install Node.js 20 LTS
RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && rm -rf /var/lib/apt/lists/*

# 3. Install Native Arduino CLI & Embedded Cores
RUN curl -fsSL https://raw.githubusercontent.com/arduino/arduino-cli/master/install.sh | BINDIR=/usr/local/bin sh \
    && arduino-cli config init --additional-urls "https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json,https://arduino.esp8266.com/stable/package_esp8266com_index.json" \
    && arduino-cli core update-index \
    && arduino-cli core install arduino:avr

# 4. Create App Directory and Non-Root Service User
RUN useradd -m -s /bin/bash -u 1001 embedxlab
WORKDIR /app

# Copy root workspace and package manifests
COPY package*.json ./
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

# Install Node dependencies
RUN npm install --prefix backend && npm install --prefix frontend

# Copy Source Trees
COPY backend ./backend
COPY frontend ./frontend

# Build Frontend and Backend TypeScript
RUN npm run build --prefix frontend
RUN npm run build --prefix backend

# Setup storage and runtime directories
RUN mkdir -p /app/data /app/projects /app/tools/bin \
    && ln -s /usr/local/bin/arduino-cli /app/tools/bin/arduino-cli \
    && chown -R embedxlab:embedxlab /app

USER embedxlab
ENV PORT=3001
ENV NODE_ENV=production

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:3001/api/system/status || exit 1

CMD ["node", "backend/dist/server.js"]
