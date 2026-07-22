// src/utils/mathUtils.js

/**
 * Calculates the Shannon Entropy of a probability distribution.
 * Entropy is a measure of uncertainty or disorder.
 * - A distribution like [0.9, 0.05, 0.05] has LOW entropy (high certainty).
 * - A distribution like [0.33, 0.33, 0.33] has HIGH entropy (low certainty).
 * @param {Array<number>} probabilities - An array of probabilities that should sum to 1.
 * @returns {number} The normalized entropy value between 0 and 1.
 */
export const shannonEntropy = (probabilities) => {
    if (!probabilities || probabilities.length === 0) {
        return 1; // Maximum uncertainty if no data
    }

    // Filter out zero probabilities to avoid log(0) which is -Infinity
    const validProbs = probabilities.filter(p => p > 0);
    if (validProbs.length === 0) {
        return 1;
    }

    // Calculate entropy
    const entropy = -validProbs
        .map(p => p * Math.log2(p))
        .reduce((acc, val) => acc + val, 0);
    
    // Normalize the entropy so it's on a scale of 0 to 1.
    // The maximum possible entropy for N items is log2(N).
    const maxEntropy = Math.log2(validProbs.length);

    if (maxEntropy === 0) {
        return 0; // Only one item, perfect certainty
    }

    return entropy / maxEntropy;
};