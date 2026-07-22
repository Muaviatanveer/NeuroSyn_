import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  Box,
  Container,
  Typography,
  Button,
  AppBar,
  Toolbar,
  IconButton,
  useTheme,
  alpha,
  Grid,
  Card,
  CardContent,
  LinearProgress,
} from '@mui/material';
// Using more thematic icons for the different components
import { Brightness4, Brightness7, Hub, AccountTree, AutoAwesome, Psychology, Code, VerifiedUser } from '@mui/icons-material';
import { motion, useScroll, useSpring } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Tilt from 'react-parallax-tilt';
import { useCustomTheme } from '../context/ThemeContext';

// The globe is still a great visual for a global intelligence system
const InteractiveGlobeScene = lazy(() => import('../components/InteractiveGlobeScene'));

export default function Landing() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { theme: currentTheme, toggleTheme } = useCustomTheme();
  const isDarkMode = currentTheme === 'dark';
  
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });

  const [isReducedMotion, setIsReducedMotion] = useState(false);
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReducedMotion(mediaQuery.matches);
    const handler = (event) => setIsReducedMotion(event.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  // Updated features to represent the entire NeuroSyn architecture
  const features = [
    { icon: <Hub aria-label="NeuroSyn Studio icon" />, title: "The Studio: Apply Intelligence", description: "The user-facing application layer. Turn deep reasoning into tangible outputs—code, insights, and structured knowledge with services like sketch-to-code and an AI-integrated IDE." },
    { icon: <AccountTree aria-label="Nuclear Engine icon" />, title: "Nuclear: Structured Reasoning", description: "For complex, defined problems. A multi-agent team plans, thinks, and debates, following a formal process of inquiry to deliver confident, coherent answers." },
    { icon: <Psychology aria-label="Aura Engine icon" />, title: "Aura: Exploratory Research", description: "For open-ended questions. Aura generates competing hypotheses and launches research agents to find the optimal path, delivering a fully-cited, evidence-based report." },
  ];

  const selfEvolvingSteps = [
    { icon: <AutoAwesome />, title: "Autonomous Ideation", description: "Provide a high-level goal. NeuroSyn acts as its own product manager, ideating concrete features to achieve it." },
    { icon: <Code />, title: "Iterative Engineering", description: "It writes, tests, fails, and refines its own code in a sandbox, autonomously debugging until verification passes." },
    { icon: <VerifiedUser />, title: "Human-in-the-Loop Deployment", description: "After successful self-correction, it queues the changes for your approval, ensuring safety and control before deploying to its own codebase." },
  ];


  return (
    <Box sx={{ background: `linear-gradient(180deg, ${theme.palette.background.default} 0%, ${alpha(theme.palette.primary.main, 0.1)} 100%)`, color: 'text.primary', overflowX: 'hidden' }}>
      <Box sx={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000 }}>
        <motion.div style={{ scaleX, height: '4px', background: theme.palette.primary.main, transformOrigin: '0%' }} />
      </Box>

      <Box sx={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0 }}>
        <Suspense fallback={<LinearProgress color="primary" />}>
          <Canvas camera={{ position: [0, 0, 5.5], fov: 45 }} gl={{ antialias: true }}>
            <InteractiveGlobeScene isDarkMode={isDarkMode} />
          </Canvas>
        </Suspense>
      </Box>

      <Box sx={{ position: 'relative', zIndex: 1 }}>
        <AppBar position="sticky" elevation={0} sx={{ background: alpha(theme.palette.background.default, 0.6), backdropFilter: 'blur(10px)' }}>
          <Toolbar>
            <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700 }} aria-label="NeuroSyn logo">🧠 NeuroSyn</Typography>
            <IconButton onClick={toggleTheme} color="inherit" aria-label={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}>
              {isDarkMode ? <Brightness7 /> : <Brightness4 />}
            </IconButton>
            <Button color="inherit" onClick={() => navigate('/login')} aria-label="Go to login page">Login</Button>
            <Button variant="contained" onClick={() => navigate('/register')} sx={{ ml: 1 }} aria-label="Request early access to NeuroSyn">Request Access</Button>
          </Toolbar>
        </AppBar>

        <Box sx={{ height: 'calc(100vh - 64px)', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <Container maxWidth="lg">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: isReducedMotion ? 0 : 1 }}>
              <Typography variant="h2" sx={{ fontWeight: 800, background: `linear-gradient(45deg, ${theme.palette.primary.main} 30%, ${theme.palette.secondary.main} 90%)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                Intelligence is an Architecture.
              </Typography>
              <Typography variant="h5" color="text.secondary" sx={{ mt: 3, mb: 5, maxWidth: '800px', mx: 'auto' }}>
                NeuroSyn is not another model. It's a complete cognitive platform—a society of specialized AI agents that reason, research, code, and autonomously evolve their own system.
              </Typography>
              <Button variant="contained" size="large" onClick={() => navigate('/register')} sx={{ px: 6, py: 1.5, fontSize: '1.2rem', fontWeight: 700, borderRadius: '50px' }} aria-label="Join the waitlist for NeuroSyn">
                Join The Waitlist
              </Button>
            </motion.div>
          </Container>
        </Box>

        <Box sx={{ py: { xs: 8, md: 12 } }}>
          <Container maxWidth="lg">
            <Box sx={{ textAlign: 'center', mb: 8 }}>
              <Typography variant="h3" sx={{ fontWeight: 800, background: `linear-gradient(45deg, ${theme.palette.primary.main} 30%, ${theme.palette.secondary.main} 90%)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                A System of Systems
              </Typography>
              <Typography variant="h6" color="text.secondary" mt={2} sx={{ maxWidth: '700px', mx: 'auto' }}>
                Robust intelligence arises from collaboration. NeuroSyn's three-tiered architecture works in concert to solve any problem.
              </Typography>
            </Box>
            <Grid container spacing={4} justifyContent="center">
              {features.map((feature, index) => (
                <Grid item xs={12} sm={6} md={4} key={index}>
                  <motion.div initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: isReducedMotion ? 0 : 0.5, delay: isReducedMotion ? 0 : index * 0.1 }}>
                    <Tilt tiltMaxAngleX={10} tiltMaxAngleY={10} glareEnable={true} glareMaxOpacity={0.3} disabled={isReducedMotion}>
                      <Card sx={{ height: '100%', p: 2, borderRadius: 4, textAlign: 'center', background: alpha(theme.palette.background.paper, 0.6), backdropFilter: 'blur(12px)', border: `1px solid ${alpha(theme.palette.divider, 0.2)}`, transition: 'transform 0.3s, box-shadow 0.3s, border-color 0.3s', '&:hover': { transform: isReducedMotion ? 'none' : 'translateY(-8px)', borderColor: alpha(theme.palette.primary.main, 0.7), boxShadow: `0px 10px 30px ${alpha(theme.palette.primary.main, 0.2)}` } }}>
                        <CardContent>
                          <Box mb={2} color="primary.main">{React.cloneElement(feature.icon, { sx: { fontSize: 40 } })}</Box>
                          <Typography variant="h6" fontWeight={600}>{feature.title}</Typography>
                          <Typography color="text.secondary">{feature.description}</Typography>
                        </CardContent>
                      </Card>
                    </Tilt>
                  </motion.div>
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>
        
        <Box sx={{ py: { xs: 8, md: 12 } }}>
          <Container maxWidth="lg">
            <Box sx={{ textAlign: 'center', mb: 8 }}>
              <Typography variant="caption" color="primary.main" sx={{ fontWeight: 'bold', textTransform: 'uppercase' }}>The Crown Jewel</Typography>
              <Typography variant="h3" sx={{ fontWeight: 800, background: `linear-gradient(45deg, ${theme.palette.primary.main} 30%, ${theme.palette.secondary.main} 90%)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                An AI That Engineers Itself
              </Typography>
              <Typography variant="h6" color="text.secondary" mt={2} sx={{ maxWidth: '800px', mx: 'auto' }}>
                This is the paradigm shift. NeuroSyn demonstrates an end-to-end loop of self-improvement, automating the core engine of technological progress.
              </Typography>
            </Box>
            <Grid container spacing={4} justifyContent="center">
              {/* === CHANGE APPLIED HERE === */}
              {/* This section now exactly mirrors the structure and styling of the section above */}
              {selfEvolvingSteps.map((step, index) => (
                <Grid item xs={12} sm={6} md={4} key={index}>
                  <motion.div initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.5 }} transition={{ duration: isReducedMotion ? 0 : 0.5, delay: isReducedMotion ? 0 : index * 0.1 }}>
                    <Tilt tiltMaxAngleX={10} tiltMaxAngleY={10} glareEnable={true} glareMaxOpacity={0.3} disabled={isReducedMotion}>
                      <Card sx={{ height: '100%', p: 2, borderRadius: 4, textAlign: 'center', background: alpha(theme.palette.background.paper, 0.6), backdropFilter: 'blur(12px)', border: `1px solid ${alpha(theme.palette.divider, 0.2)}`, transition: 'transform 0.3s, box-shadow 0.3s, border-color 0.3s', '&:hover': { transform: isReducedMotion ? 'none' : 'translateY(-8px)', borderColor: alpha(theme.palette.primary.main, 0.7), boxShadow: `0px 10px 30px ${alpha(theme.palette.primary.main, 0.2)}` } }}>
                        <CardContent>
                          <Box mb={2} color="primary.main">{React.cloneElement(step.icon, { sx: { fontSize: 40 } })}</Box>
                          <Typography variant="h6" fontWeight={600}>{step.title}</Typography>
                          <Typography color="text.secondary">{step.description}</Typography>
                        </CardContent>
                      </Card>
                    </Tilt>
                  </motion.div>
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>

        <Box sx={{ py: 12, textAlign: 'center' }}>
          <Container maxWidth="md">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: isReducedMotion ? 0 : 0.8 }}>
              <Typography variant="h2" sx={{ fontWeight: 800, background: `linear-gradient(45deg, ${theme.palette.primary.main} 30%, ${theme.palette.secondary.main} 90%)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                The Next Step in Intelligence.
              </Typography>
              <Typography variant="h6" color="text.secondary" mb={4}>Move beyond instruction-following. Engage with a system that exhibits true agency.</Typography>
              <Button variant="contained" size="large" color="primary" onClick={() => navigate('/register')} sx={{ px: 8, py: 2, fontSize: '1.2rem', fontWeight: 700, borderRadius: '50px' }} aria-label="Request early access to the NeuroSyn platform">
                Request Early Access
              </Button>
            </motion.div>
          </Container>
        </Box>

        <Box component="footer" sx={{ py: 4, background: alpha(theme.palette.background.paper, 0.5) }}>
          <Container maxWidth="lg">
            <Typography variant="body2" color="text.secondary" textAlign="center">© 2025 NeuroSyn. Intelligence is an Architecture.</Typography>
          </Container>
        </Box>
      </Box>
    </Box>
  );
}