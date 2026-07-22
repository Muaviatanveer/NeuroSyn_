import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Tabs,
  Tab,
  LinearProgress,
} from '@mui/material';
import {
  People,
  Chat,
  TrendingUp,
  Block,
  CheckCircle,
  Edit,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import axios from '../config/axios';
import toast from 'react-hot-toast';

const Admin = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [editDialog, setEditDialog] = useState(false);
  const [currentTab, setCurrentTab] = useState(0);
  // const [analytics, setAnalytics] = useState(null); // ✅ fixed

  const fetchDashboardData = useCallback(async () => {
    try {
      const [statsResponse, usersResponse, /*analyticsResponse*/] = await Promise.all([
        axios.get('/api/admin/stats'),
        axios.get('/api/admin/users?limit=50'),
        axios.get('/api/admin/analytics'),
      ]);

      setStats(statsResponse.data.overview);
      setUsers(usersResponse.data.users);
      // setAnalytics(analyticsResponse.data);
    } catch (error) {
      console.error('Failed to fetch admin data:', error);
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleUserUpdate = async (userId, updates) => {
    try {
      await axios.patch(`/api/admin/users/${userId}`, updates);
      toast.success('User updated successfully');
      fetchDashboardData();
      setEditDialog(false);
    } catch (error) {
      console.error('Failed to update user:', error);
      toast.error('Failed to update user');
    }
  };

  const handleBanUser = (user) => {
    handleUserUpdate(user._id, { isActive: !user.isActive });
  };

  const TabPanel = ({ children, value, index }) => (
    <div hidden={value !== index}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
    },
  };

  if (loading) return <LinearProgress />;

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      <Box>
        <Typography variant="h4" fontWeight={600} mb={4}>
          Admin Dashboard
        </Typography>

        {/* Stats Cards */}
        <motion.div variants={itemVariants}>
          <Grid container spacing={3} mb={4}>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" mb={2}>
                    <People color="primary" sx={{ mr: 1 }} />
                    <Typography variant="h6">Total Users</Typography>
                  </Box>
                  <Typography variant="h4" fontWeight={600}>
                    {stats.totalUsers || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {stats.premiumUsers || 0} Premium
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" mb={2}>
                    <Chat color="primary" sx={{ mr: 1 }} />
                    <Typography variant="h6">Total Chats</Typography>
                  </Box>
                  <Typography variant="h4" fontWeight={600}>
                    {stats.totalChats || 0}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" mb={2}>
                    <TrendingUp color="primary" sx={{ mr: 1 }} />
                    <Typography variant="h6">API Usage</Typography>
                  </Box>
                  <Typography variant="h4" fontWeight={600}>
                    {stats.totalApiUsage || 0}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" mb={2}>
                    <CheckCircle color="primary" sx={{ mr: 1 }} />
                    <Typography variant="h6">Premium Users</Typography>
                  </Box>
                  <Typography variant="h4" fontWeight={600}>
                    {stats.premiumUsers || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {((stats.premiumUsers || 0) / (stats.totalUsers || 1) * 100).toFixed(1)}% conversion
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </motion.div>

        {/* Tabs */}
        <motion.div variants={itemVariants}>
          <Card>
            <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
              <Tabs value={currentTab} onChange={(e, newValue) => setCurrentTab(newValue)}>
                <Tab label="Users" />
                <Tab label="Analytics" />
                <Tab label="Settings" />
              </Tabs>
            </Box>

            {/* Users Tab */}
            <TabPanel value={currentTab} index={0}>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>User</TableCell>
                      <TableCell>Plan</TableCell>
                      <TableCell>Usage</TableCell>
                      <TableCell>Joined</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user._id}>
                        <TableCell>
                          <Box>
                            <Typography variant="body2" fontWeight={600}>
                              {user.firstName} {user.lastName}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {user.email}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={user.plan}
                            color={user.plan === 'premium' ? 'primary' : 'default'}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {user.apiUsage?.total || 0} total
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {user.apiUsage?.monthly || 0} this month
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {format(new Date(user.createdAt), 'MMM d, yyyy')}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={user.isActive ? 'Active' : 'Banned'}
                            color={user.isActive ? 'success' : 'error'}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <IconButton
                            size="small"
                            onClick={() => {
                              setSelectedUser(user);
                              setEditDialog(true);
                            }}
                          >
                            <Edit />
                          </IconButton>
                          <IconButton
                            size="small"
                            onClick={() => handleBanUser(user)}
                            color={user.isActive ? 'error' : 'success'}
                          >
                            {user.isActive ? <Block /> : <CheckCircle />}
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </TabPanel>
            {/* <TabPanel value={currentTab} index={1}>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" mb={2}>User Registrations</Typography>
                  {analytics ? (
                    <Box>
                      <Typography>Total Registered Users: {analytics.totalUsers}</Typography>
                      <Typography>New Users Today: {analytics.newUsersToday}</Typography>
                    </Box>
                  ) : (
                    <Typography color="text.secondary">Loading analytics...</Typography>
                  )}
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" mb={2}>Chat Activity</Typography>
                  {analytics ? (
                    <Box>
                      <Typography>Total Chats: {analytics.totalChats}</Typography>
                      <Typography>Chats Today: {analytics.chatsToday}</Typography>
                    </Box>
                  ) : (
                    <Typography color="text.secondary">Loading analytics...</Typography>
                  )}
                </Grid>
              </Grid>
            </TabPanel>  */} 
            {/* Analytics Tab */}
            <TabPanel value={currentTab} index={1}>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" mb={2}>User Registrations</Typography>
                  <Box sx={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Typography color="text.secondary">
                      Chart component would go here
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" mb={2}>Chat Activity</Typography>
                  <Box sx={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Typography color="text.secondary">
                      Chart component would go here
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </TabPanel>

            {/* Settings Tab */}
            <TabPanel value={currentTab} index={2}>
              <Box sx={{ p: 3 }}>
                <Typography variant="h6" mb={3}>System Settings</Typography>
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <TextField label="Max Free Requests" type="number" defaultValue={50} fullWidth margin="normal" />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <TextField label="Max File Size (MB)" type="number" defaultValue={10} fullWidth margin="normal" />
                  </Grid>
                </Grid>
                <Button variant="contained" sx={{ mt: 3 }}>
                  Save Settings
                </Button>
              </Box>
            </TabPanel>
          </Card>
        </motion.div>

        {/* Edit User Dialog */}
        <Dialog open={editDialog} onClose={() => setEditDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Edit User</DialogTitle>
          <DialogContent>
            {selectedUser && (
              <Box sx={{ pt: 1 }}>
                <TextField label="First Name" defaultValue={selectedUser.firstName} fullWidth margin="normal" />
                <TextField label="Last Name" defaultValue={selectedUser.lastName} fullWidth margin="normal" />
                <TextField label="Plan" select defaultValue={selectedUser.plan} fullWidth margin="normal">
                  <MenuItem value="free">Free</MenuItem>
                  <MenuItem value="premium">Premium</MenuItem>
                </TextField>
                <TextField
                  label="Status"
                  select
                  defaultValue={selectedUser.isActive ? 'active' : 'banned'}
                  fullWidth
                  margin="normal"
                >
                  <MenuItem value="active">Active</MenuItem>
                  <MenuItem value="banned">Banned</MenuItem>
                </TextField>
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditDialog(false)}>Cancel</Button>
            <Button variant="contained" onClick={() => setEditDialog(false)}>
              Save Changes
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </motion.div>
  );
};

export default Admin;
