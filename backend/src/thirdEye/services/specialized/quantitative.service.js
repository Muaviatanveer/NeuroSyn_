import { linearRegression, linearRegressionLine } from 'simple-statistics';
import logger from '../../../utils/logger.js';

/**
 * Extracts numerical data points from a user prompt.
 * @param {string} prompt The user's prompt.
 * @returns {Array<number> | null} An array of numbers or null if none are found.
 */
const extractDataPoints = (prompt) => {
    const matches = prompt.match(/(\d+(\.\d+)?)/g);
    return matches ? matches.map(Number) : null;
};

/**
 * Performs quantitative analysis and forecasting on numerical data.
 * @param {import('../models/PredictionReport.model.js').default} report - The Mongoose document.
 */
export const runQuantitativeAnalysis = async (report) => {
    const { _id: reportId, prompt } = report;
    logger.info(`[QuantitativeService][${reportId}] Running quantitative analysis.`);

    const data = extractDataPoints(prompt);
    if (!data || data.length < 3) {
        throw new Error("Quantitative analysis requires at least 3 numerical data points in the prompt.");
    }

    // Prepare data for linear regression (map to [x, y] coordinates)
    const points = data.map((y, i) => [i, y]);
    const regression = linearRegression(points);
    const line = linearRegressionLine(regression);

    // Predict the next data point
    const nextX = data.length;
    const nextY = line(nextX);

    const summary = `Based on a linear regression of the provided data (${data.length} points), the model detected a trend with a slope of ${regression.m.toFixed(2)}. The forecast for the next data point in the sequence is approximately ${nextY.toFixed(2)}.`;
    
    // Create data for a real visualization
    const visualizationData = {
        labels: data.map((_, i) => `Day ${i + 1}`),
        datasets: [
            {
                label: 'Historical Data',
                data: data,
                borderColor: 'rgb(75, 192, 192)',
                backgroundColor: 'rgba(75, 192, 192, 0.5)',
                type: 'bar',
            },
            {
                label: 'Trend Line',
                data: data.map((_, i) => line(i)),
                borderColor: 'rgb(255, 99, 132)',
                backgroundColor: 'rgba(255, 99, 132, 0.5)',
                type: 'line',
                pointRadius: 0,
            }
        ]
    };

    return {
        prompt,
        summary,
        recommendations: [{
            topic: 'Forecasted Value',
            action: `The predicted value for the next period is ${nextY.toFixed(2)}.`,
            priority: 'High',
            probability: null, // Probability isn't applicable here
        }],
        visualizations: [{
            type: 'line_chart',
            title: 'Sales Trend and Forecast',
            data: visualizationData,
        }],
        metrics: {
            certainty: null, // Not applicable
            distribution: 'Quantitative Forecast'
        }
    };
};