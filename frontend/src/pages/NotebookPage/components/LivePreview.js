import React from 'react';
import { Box, Typography, Divider, alpha } from '@mui/material';

const LivePreview = ({ htmlCode, cssCode }) => {
  // The srcDoc combines the HTML and CSS to render in the iframe
  const srcDoc = `
    <html>
      <head>
        <style>${cssCode}</style>
      </head>
      <body>${htmlCode}</body>
    </html>
  `;

  return (
    <Box
      sx={{
        width: '40%', // Takes up a portion of the screen
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        borderLeft: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        height: '100vh', // Ensure it fills the full height
      }}
    >
      <Box
        sx={{
          p: 2,
          bgcolor: (theme) => alpha(theme.palette.background.default, 0.5),
        }}
      >
        <Typography variant="h6" component="h2">
          Live Preview
        </Typography>
      </Box>
      <Divider />
      <Box sx={{ flexGrow: 1, position: 'relative' }}>
        <iframe
          srcDoc={srcDoc}
          title="Live HTML/CSS Preview"
          sandbox="allow-scripts"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            border: 'none',
            backgroundColor: '#ffffff', // Always a white background for content
          }}
        />
      </Box>
    </Box>
  );
};

export default LivePreview;