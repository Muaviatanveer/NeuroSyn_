FROM python:3.11-slim

ENV DEBIAN_FRONTEND=noninteractive

# Install system-level dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    gcc \
    git \
    libffi-dev \
    libssl-dev \
    libxml2-dev \
    libxslt1-dev \
    zlib1g-dev \
    libjpeg-dev \
    libblas-dev \
    liblapack-dev \
    gfortran \
    tesseract-ocr \
    libgl1-mesa-glx \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Upgrade pip and install Python libraries
RUN pip install --no-cache-dir --upgrade pip setuptools wheel \
 && pip install --no-cache-dir \
    numpy \
    pandas \
    matplotlib \
    seaborn \
    scikit-learn \
    scipy \
    sympy \
    statsmodels \
    requests \
    beautifulsoup4 \
    lxml \
    Pillow \
    opencv-python-headless \
    plotly \
    tqdm \
    PyYAML \
    transformers \
    torch \
    torchvision \
    torchaudio \
    keras \
    tensorflow \
    xgboost \
    lightgbm \
    catboost \
    nltk \
    spacy \
    openpyxl \
    ipython \
    jupyterlab \
    pytesseract

# Download NLTK and spaCy models (optional)
RUN python -m nltk.downloader punkt \
 && python -m spacy download en_core_web_sm

# Set working directory
WORKDIR /app
