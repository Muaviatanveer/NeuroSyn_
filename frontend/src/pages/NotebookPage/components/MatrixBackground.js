import React, { useRef, useEffect } from 'react';
import { Box, useTheme } from '@mui/material';

const MatrixBackground = () => {
    const canvasRef = useRef(null);
    const theme = useTheme();

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const context = canvas.getContext('2d');
        let animationFrameId;

        // --- Configuration ---
        const characters = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ<>/?;:"\'|[]{}=+-_*&^%$#@!';
        const fontSize = 16;
        let columns = 0;
        let drops = [];

        // --- Resize and Initialization ---
        const initialize = () => {
            const dpr = window.devicePixelRatio || 1;
            const rect = canvas.getBoundingClientRect();
            canvas.width = rect.width * dpr;
            canvas.height = rect.height * dpr;
            context.scale(dpr, dpr);

            columns = Math.floor(canvas.width / dpr / fontSize);
            // IMPORTANT: Initialize drops array ONCE for the current size
            drops = [];
            for (let i = 0; i < columns; i++) {
                drops[i] = 1;
            }
        };

        // --- Animation Loop ---
        const draw = () => {
            // Semi-transparent background to create the fading trail effect
            context.fillStyle = 'rgba(15, 23, 42, 0.05)';
            context.fillRect(0, 0, canvas.width, canvas.height);

            // Set text color and font
            context.fillStyle = theme.palette.primary.main;
            context.font = `${fontSize}px monospace`;

            // Loop through each column
            for (let i = 0; i < drops.length; i++) {
                const text = characters.charAt(Math.floor(Math.random() * characters.length));
                context.fillText(text, i * fontSize, drops[i] * fontSize);

                // Reset the drop to the top randomly to make the rain uneven
                if (drops[i] * fontSize > canvas.height / (window.devicePixelRatio || 1) && Math.random() > 0.975) {
                    drops[i] = 0;
                }
                
                // Move the drop down
                drops[i]++;
            }
        };

        const animate = () => {
            draw();
            animationFrameId = window.requestAnimationFrame(animate);
        };
        
        // --- Setup and Cleanup ---
        initialize(); // Initial setup
        animate(); // Start the animation

        window.addEventListener('resize', initialize); // Re-initialize on resize

        return () => {
            window.cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', initialize);
        };
    }, [theme.palette.primary.main]); // Re-run effect if theme changes

    return (
        <Box
            sx={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: -1, // Ensure it's behind everything
                // Add a solid fallback background color
                bgcolor: '#0f172a' 
            }}
        >
            <canvas
                ref={canvasRef}
                style={{ width: '100%', height: '100%', display: 'block' }}
            />
        </Box>
    );
};

export default MatrixBackground;