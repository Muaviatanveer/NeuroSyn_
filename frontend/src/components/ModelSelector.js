import React, { useState } from 'react';
import { Chip, Menu, MenuItem, Box, Typography, Tooltip, useTheme, alpha } from '@mui/material';
import { 
    KeyboardArrowDown as KeyboardArrowDownIcon,
    FlashOn as FlashOnIcon,
    AutoAwesome as AutoAwesomeIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useModel } from '../context/ModelContext';

const MODELS = {
  free: {
    name: 'NOX',
    icon: <FlashOnIcon />,
    description: 'Fast, direct answers.',
  },
  premium: {
    name: 'Nuclear X',
    icon: <AutoAwesomeIcon />,
    description: 'Deep multi-agent reasoning.',
  }
};

const ModelSelector = () => {
  const { user } = useAuth();
  const { selectedModel, setSelectedModel } = useModel();
  const [anchorEl, setAnchorEl] = useState(null);
  const theme = useTheme();
  const open = Boolean(anchorEl);

  const handleClick = (event) => {
    if (user?.plan === 'premium') {
      setAnchorEl(event.currentTarget);
    }
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleSelect = (model) => {
    setSelectedModel(model);
    handleClose();
  };

  const isPremium = selectedModel === 'premium';
  const currentModel = isPremium ? MODELS.premium : MODELS.free;
  const chipColor = isPremium ? 'secondary' : 'default';

  const selectorChip = (
    <Chip
      icon={currentModel.icon}
      label={currentModel.name}
      onClick={handleClick}
      onDelete={user?.plan === 'premium' ? handleClick : undefined}
      deleteIcon={<KeyboardArrowDownIcon />}
      variant="outlined"
      color={chipColor}
      sx={{
        cursor: user?.plan === 'premium' ? 'pointer' : 'default',
        '& .MuiChip-label': { fontWeight: 600 },
        '& .MuiChip-icon': { color: isPremium ? theme.palette.secondary.light : 'inherit' },
        ...(isPremium && {
            boxShadow: `0 0 8px ${alpha(theme.palette.secondary.main, 0.5)}`,
            borderColor: theme.palette.secondary.light,
        })
      }}
    />
  );

  return (
    <>
      {user?.plan !== 'premium' ? (
        <Tooltip title="Upgrade to Premium to unlock Nuclear X">
          {selectorChip}
        </Tooltip>
      ) : (
        selectorChip
      )}
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        MenuListProps={{ sx: { width: 280, p: 1 } }}
        PaperProps={{
            sx: {
                overflow: 'visible',
                mt: 1.5,
                borderRadius: '16px',
                backgroundColor: '#1A202C',
                color: theme.palette.text.primary,
                border: `1px solid ${alpha(theme.palette.divider, 0.2)}`,
                boxShadow: '0px 10px 25px -5px rgba(0,0,0,0.7)',
            }
        }}
      >
        <MenuItem 
          onClick={() => handleSelect('free')} 
          selected={selectedModel === 'free'}
          sx={{ 
            borderRadius: '12px', p: 1.5, display: 'flex', gap: 1.5,
            '&:hover': { backgroundColor: alpha(theme.palette.primary.dark, 0.3) },
            '&.Mui-selected': { 
                backgroundColor: alpha(theme.palette.primary.main, 0.3),
                '&:hover': { backgroundColor: alpha(theme.palette.primary.main, 0.4) }
            }
          }}
        >
          {MODELS.free.icon}
          <Box>
            <Typography variant="body1" sx={{ fontWeight: 500 }}>{MODELS.free.name}</Typography>
            <Typography variant="caption" sx={{ color: theme.palette.text.secondary }}>{MODELS.free.description}</Typography>
          </Box>
        </MenuItem>
        <MenuItem 
          onClick={() => handleSelect('premium')} 
          selected={selectedModel === 'premium'}
          sx={{ 
            borderRadius: '12px', p: 1.5, display: 'flex', gap: 1.5,
            '&:hover': { backgroundColor: alpha(theme.palette.primary.dark, 0.3) },
            '&.Mui-selected': { 
                backgroundColor: alpha(theme.palette.primary.main, 0.3),
                '&:hover': { backgroundColor: alpha(theme.palette.primary.main, 0.4) }
            }
          }}
        >
          {MODELS.premium.icon}
          <Box>
            <Typography variant="body1" sx={{ fontWeight: 500 }}>{MODELS.premium.name}</Typography>
            <Typography variant="caption" sx={{ color: theme.palette.text.secondary }}>{MODELS.premium.description}</Typography>
          </Box>
        </MenuItem>
      </Menu>
    </>
  );
};

export default ModelSelector;