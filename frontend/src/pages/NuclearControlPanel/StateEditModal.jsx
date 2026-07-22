import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  FormControlLabel,
  Switch,
  Slider,
  TextField,
  Typography,
  Grid,
} from '@mui/material';

const StateEditModal = ({ open, onClose, currentState, onSave }) => {
  const [safeMode, setSafeMode] = useState(true);
  const [autonomyLevel, setAutonomyLevel] = useState(5);
  const [goal, setGoal] = useState('');

  useEffect(() => {
    if (currentState) {
      setSafeMode(currentState.safeMode ?? true);
      setAutonomyLevel(currentState.autonomyLevel ?? 5);
      setGoal(currentState.goal ?? 'Optimize existing code for performance and security.');
    }
  }, [currentState, open]);

  const handleSave = () => {
    onSave({
      safeMode,
      autonomyLevel,
      goal,
    });
    onClose();
  };

  const marks = Array.from({ length: 11 }, (_, i) => ({ value: i, label: i.toString() }));

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Update AGI Directives</DialogTitle>
      <DialogContent>
        <Box sx={{ pt: 2 }}>
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12}>
              <Typography gutterBottom>System Goal Directive</Typography>
              <TextField
                fullWidth
                variant="outlined"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="e.g., Increase user engagement by adding new features."
              />
            </Grid>

            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={safeMode}
                    onChange={(e) => setSafeMode(e.target.checked)}
                    color="primary"
                  />
                }
                label="Safe Mode"
              />
              <Typography variant="caption" display="block">
                In Safe Mode, the AGI can only propose non-critical bug fixes and optimizations.
              </Typography>
            </Grid>
            
            <Grid item xs={12}>
              <Typography gutterBottom>Autonomy Level ({autonomyLevel})</Typography>
              <Slider
                value={autonomyLevel}
                onChange={(e, newValue) => setAutonomyLevel(newValue)}
                aria-labelledby="autonomy-level-slider"
                valueLabelDisplay="auto"
                step={1}
                marks={marks}
                min={0}
                max={10}
              />
              <Typography variant="caption" display="block">
                Level 0: Halted. Level 5: Propose only. Level 10: Max autonomy (future use).
              </Typography>
            </Grid>
          </Grid>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} variant="contained">Save Changes</Button>
      </DialogActions>
    </Dialog>
  );
};

export default StateEditModal;