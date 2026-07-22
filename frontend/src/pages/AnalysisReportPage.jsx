import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import api from '../config/axios';
import { Box, Typography, Alert, Paper, List, ListItem, ListItemText, Divider, Chip, useTheme, alpha } from '@mui/material';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend } from 'chart.js';

// --- 🚨 NEW IMPORTS FOR MARKDOWN ---
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// Register all Chart.js components
ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend);

/**
 * ReportDisplay Component (Child)
 * Renders the final analysis report.
 */
const ReportDisplay = ({ result }) => {
    const theme = useTheme();

    if (!result) {
        return <Alert severity="error">Analysis completed, but the result data is missing.</Alert>;
    }

    const analysis = result.evaluatedAnalysis;
    const finalReport = result.finalReport;

    // --- 🚨 BULLETPROOF CHART FIX 🚨 ---
    // Instead of relying on the backend visualization object, we build the chart 
    // dynamically from the guaranteed 'recommendations' array.
    const renderChart = () => {
        const drivers = finalReport?.recommendations || [];
        
        if (drivers.length === 0) {
            return <Alert severity="warning">Visualization data is incomplete.</Alert>;
        }

        const chartData = {
            labels: drivers.map(d => d.topic),
            datasets: [
                {
                    label: 'System Influence (%)',
                    data: drivers.map(d => (d.probability * 100).toFixed(1)),
                    backgroundColor: alpha(theme.palette.primary.main, 0.6), 
                    borderColor: theme.palette.primary.main,
                    borderWidth: 2,
                    borderRadius: 4, 
                }
            ]
        };

        const options = {
            responsive: true,
            plugins: {
                legend: { position: 'top', labels: { color: theme.palette.text.secondary } },
                title: { display: false } // Hidden because we already have a header
            },
            scales: {
                y: { 
                    beginAtZero: true,
                    ticks: { color: theme.palette.text.secondary }, 
                    grid: { color: alpha(theme.palette.text.primary, 0.1) } 
                },
                x: { 
                    ticks: { color: theme.palette.text.secondary }, 
                    grid: { display: false } 
                }
            }
        };

        return <Bar options={options} data={chartData} />;
    };

    // Determine the text to show (Prefer the new markdownReport, fallback to the old summary text)
    const reportContent = finalReport?.markdownReport || finalReport?.summary?.[0]?.text || "No summary available.";

    return (
        <Paper
            elevation={12}
            sx={{
                p: { xs: 2, sm: 3, md: 5 },
                maxWidth: '1000px', // Made slightly wider for beautiful tables
                width: '95%',
                maxHeight: '90vh',
                overflowY: 'auto',
                backgroundColor: alpha(theme.palette.background.paper, 0.8),
                backdropFilter: 'blur(12px)',
                border: '1px solid',
                borderColor: alpha(theme.palette.common.white, 0.1),
                borderTop: `4px solid ${alpha(theme.palette.primary.main, 0.8)}`,
                boxShadow: `0 8px 32px 0 ${alpha(theme.palette.common.black, 0.5)}`,
                '&::-webkit-scrollbar': { width: '8px' },
                '&::-webkit-scrollbar-thumb': { backgroundColor: alpha(theme.palette.primary.main, 0.5), borderRadius: '4px' }
            }}
        >
            <Typography variant="h3" gutterBottom sx={{ fontWeight: '900', color: theme.palette.primary.light, letterSpacing: 1 }}>
                ThirdEye Strategic Forecast
            </Typography>
            <Typography variant="body2" sx={{ mb: 4, fontStyle: 'italic', color: theme.palette.text.secondary, borderLeft: `3px solid ${theme.palette.primary.main}`, pl: 2 }}>
                <strong>Prompt:</strong> "{result?.prompt || 'N/A'}"
            </Typography>
            
            <Box sx={{ display: 'flex', gap: 2, mb: 4, flexWrap: 'wrap', p: 2, backgroundColor: alpha(theme.palette.common.black, 0.2), borderRadius: 2 }}>
                <Typography variant="button" sx={{ color: theme.palette.text.secondary, mt: 0.5 }}>SYSTEM CONFIDENCE:</Typography>
                <Chip label={`${(analysis?.metrics?.certainty * 100).toFixed(1)}%`} color={analysis?.metrics?.certainty > 0.7 ? "success" : "warning"} sx={{ fontWeight: 'bold' }} />
                <Chip label={`Distribution: ${analysis?.metrics?.distribution || 'N/A'}`} color="secondary" variant="outlined" />
            </Box>

            <Divider sx={{ my: 3, borderColor: alpha(theme.palette.common.white, 0.2) }} />

            {/* --- 🚨 THIS IS THE MAGIC MARKDOWN RENDERER 🚨 --- */}
            <Box sx={{ 
                // Custom CSS to make the Markdown look stunning in your Dark Theme MUI
                '& h1, & h2': { color: theme.palette.primary.light, borderBottom: `1px solid ${alpha(theme.palette.common.white, 0.1)}`, pb: 1, mt: 5, mb: 3, fontWeight: 700 },
                '& h3': { color: theme.palette.secondary.light, mt: 4, mb: 2, fontWeight: 600 },
                '& p': { lineHeight: 1.8, fontSize: '1.05rem', mb: 2, color: theme.palette.text.primary },
                '& strong': { color: theme.palette.primary.main },
                '& ul, & ol': { mb: 3, pl: 3 },
                '& li': { mb: 1, lineHeight: 1.7 },
                // STUNNING TABLES
                '& table': { width: '100%', borderCollapse: 'collapse', mb: 4, mt: 2, overflow: 'hidden', borderRadius: '8px', boxShadow: `0 4px 12px ${alpha(theme.palette.common.black, 0.3)}` },
                '& th': { backgroundColor: alpha(theme.palette.primary.dark, 0.4), color: theme.palette.common.white, p: 2, textAlign: 'left', fontWeight: 'bold', border: `1px solid ${alpha(theme.palette.common.white, 0.1)}` },
                '& td': { p: 2, border: `1px solid ${alpha(theme.palette.common.white, 0.1)}`, color: theme.palette.text.secondary, backgroundColor: alpha(theme.palette.common.black, 0.1) },
                '& tr:nth-of-type(even) td': { backgroundColor: alpha(theme.palette.common.black, 0.2) }
            }}>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {reportContent}
                </ReactMarkdown>
            </Box>
            {/* --- END MARKDOWN RENDERER --- */}

            <Divider sx={{ my: 5, borderColor: alpha(theme.palette.common.white, 0.2) }} />

            <Typography variant="h4" gutterBottom sx={{ color: theme.palette.primary.light, fontWeight: 'bold' }}>Graph Traversal Analytics</Typography>
            
            <Box sx={{ mt: 4, mb: 6 }}>
                {renderChart()}
            </Box>

            <Typography variant="h5" gutterBottom sx={{ color: theme.palette.secondary.light }}>System Recommendations</Typography>
            <List sx={{ backgroundColor: alpha(theme.palette.common.black, 0.2), borderRadius: 2, p: 1 }}>
                {finalReport?.recommendations && finalReport.recommendations.length > 0 ? (
                    finalReport.recommendations.map((rec, index) => (
                        <ListItem key={index} divider={index !== finalReport.recommendations.length - 1} sx={{ borderColor: alpha(theme.palette.common.white, 0.05) }}>
                            <ListItemText 
                                primary={<Typography variant="h6" sx={{ color: theme.palette.text.primary }}>{rec.topic}</Typography>} 
                                secondary={<Typography variant="body2" sx={{ color: theme.palette.text.secondary }}>{rec.action}</Typography>} 
                            />
                            <Box sx={{ textAlign: 'right' }}>
                                <Chip label={rec.priority} size="small" color={rec.priority === 'Critical' ? 'error' : rec.priority === 'High' ? 'warning' : 'primary'} sx={{ mb: 1 }}/>
                                {rec.probability !== null && typeof rec.probability !== 'undefined' && (
                                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: theme.palette.primary.main }}>
                                        {`${(rec.probability * 100).toFixed(1)}%`}
                                    </Typography>
                                )}
                            </Box>
                        </ListItem>
                    ))
                ) : (
                    <ListItem><ListItemText primary="No system node recommendations available." /></ListItem>
                )}
            </List>
        </Paper>
    );
};

/**
 * AnalysisReportPage Component (Parent)
 * Manages fetching data and overall state.
 */
const AnalysisReportPage = () => {
    const { reportId } = useParams();
    const [status, setStatus] = useState('loading');
    const [report, setReport] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');
    const [timer, setTimer] = useState(0);
    const timeoutRef = useRef(null);
    const theme = useTheme();

    useEffect(() => {
        const fetchReport = async () => {
            try {
                const res = await api.get(`/api/thirdeye/report/${reportId}`);
                if (['queued', 'processing', 'analyzing', 'finalizing'].includes(res.data.status)) {
                    timeoutRef.current = setTimeout(fetchReport, 3000);
                } else if (res.data.status === 'completed') {
                    setReport(res.data);
                    setStatus('completed');
                } else {
                    setErrorMsg(res.data.error?.message || 'Analysis failed with an unknown error.');
                    setStatus('error');
                }
            } catch (err) {
                setErrorMsg('Failed to fetch the analysis report. Please check the console for details.');
                setStatus('error');
            }
        };
        fetchReport();
        return () => clearTimeout(timeoutRef.current);
    }, [reportId]);

    useEffect(() => {
        let interval;
        if (status === 'loading') {
            interval = setInterval(() => setTimer(prev => prev + 1), 1000);
        }
        return () => clearInterval(interval);
    }, [status]);

    const renderContent = () => {
        switch (status) {
            case 'loading':
                return (
                    <Box textAlign="center">
                        <Typography variant="h3" sx={{ fontWeight: 500, letterSpacing: 3, textTransform: 'uppercase', color: theme.palette.primary.main }}>Processing Graph</Typography>
                        <Typography variant="h1" sx={{ fontFamily: 'Roboto Mono, monospace', mt: 2, color: theme.palette.common.white, textShadow: `0 0 20px ${alpha(theme.palette.primary.main, 0.8)}` }}>{timer}s</Typography>
                    </Box>
                );
            case 'completed':
                return <ReportDisplay result={report} />;
            case 'error':
                return <Alert severity="error" variant="filled" sx={{ fontSize: '1.2rem', p: 3 }}>{errorMsg}</Alert>;
            default:
                return null;
        }
    };

    return (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', minHeight: '100vh', backgroundColor: '#0f172a', color: theme.palette.text.primary, p: 2 }}>
            {renderContent()}
        </Box>
    );
};

export default AnalysisReportPage;