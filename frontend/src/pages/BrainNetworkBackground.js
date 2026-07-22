// src/components/BrainNetworkBackground.js

import React, { useRef, useEffect, useCallback } from 'react';
import { Box, useTheme, alpha } from '@mui/material';

const BrainNetworkBackground = () => {
    const canvasRef = useRef(null);
    const theme = useTheme();
    // Using refs for animation state to avoid re-renders on every frame
    const particlesRef = useRef([]);
    const animationFrameId = useRef(null);
    const mouse = useRef({ x: null, y: null, radius: 150 });

    const runAnimation = useCallback((canvas, ctx, width, height) => {
        // --- Configuration ---
        const config = {
            particleCount: Math.min(Math.floor((width * height) / 9000), 150),
            primaryColor: theme.palette.primary.main,
            secondaryColor: theme.palette.secondary.main,
            fireColor: theme.palette.common.white,
            mouseRepelStrength: 0.8,
            connectionDistance: 120,
            fireChance: 0.0005,
        };

        class Particle {
            constructor() {
                this.x = Math.random() * width;
                this.y = Math.random() * height;
                this.z = Math.random() * 0.7 + 0.3; // Depth: 0.3 (far) to 1.0 (close)
                this.size = (Math.random() * 2 + 1) * this.z;
                this.baseSpeed = 1.2;
                this.speedX = (Math.random() - 0.5) * this.baseSpeed;
                this.speedY = (Math.random() - 0.5) * this.baseSpeed;
                this.color = Math.random() > 0.5 ? config.primaryColor : config.secondaryColor;
                this.isFiring = false;
                this.fireProgress = 0;
                this.fireTarget = null;
            }

            update() {
                if (mouse.current.x != null) {
                    const dx = this.x - mouse.current.x;
                    const dy = this.y - mouse.current.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    if (distance < mouse.current.radius) {
                        const force = (mouse.current.radius - distance) / mouse.current.radius;
                        this.x += (dx / distance) * force * config.mouseRepelStrength;
                        this.y += (dy / distance) * force * config.mouseRepelStrength;
                    }
                }
                this.x += this.speedX;
                this.y += this.speedY;
                if (this.x > width + this.size) this.x = -this.size;
                if (this.x < -this.size) this.x = width + this.size;
                if (this.y > height + this.size) this.y = -this.size;
                if (this.y < -this.size) this.y = height + this.size;
                if (this.isFiring) {
                    this.fireProgress += 0.05;
                    if (this.fireProgress >= 1) {
                        this.isFiring = false; this.fireProgress = 0; this.fireTarget = null;
                    }
                }
            }

            draw() {
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fillStyle = this.color;
                ctx.shadowColor = this.color;
                ctx.shadowBlur = 10;
                ctx.globalAlpha = 0.6 + this.z * 0.4;
                ctx.fill();
                ctx.globalAlpha = 1;
                ctx.shadowBlur = 0;
            }

            fire() {
                if (this.isFiring) return;
                let closest = null;
                let minDistance = config.connectionDistance;
                for (const other of particlesRef.current) {
                    if (this === other) continue;
                    const distance = Math.sqrt((this.x - other.x) ** 2 + (this.y - other.y) ** 2);
                    if (distance < minDistance) {
                        minDistance = distance;
                        closest = other;
                    }
                }
                if (closest) {
                    this.isFiring = true;
                    this.fireTarget = closest;
                }
            }
        }

        const init = () => {
            particlesRef.current = [];
            for (let i = 0; i < config.particleCount; i++) {
                particlesRef.current.push(new Particle());
            }
        };

        const drawPulse = (from, to, progress) => {
            const pulseX = from.x + (to.x - from.x) * progress;
            const pulseY = from.y + (to.y - from.y) * progress;
            const pulseSize = from.size * (1 - progress) + 3;
            const pulseOpacity = Math.sin(progress * Math.PI);
            ctx.beginPath();
            ctx.arc(pulseX, pulseY, pulseSize, 0, Math.PI * 2);
            ctx.fillStyle = config.fireColor;
            ctx.shadowColor = config.fireColor;
            ctx.shadowBlur = 15;
            ctx.globalAlpha = pulseOpacity;
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.globalAlpha = 1;
        };

        const connect = () => {
            const pulse = (Math.sin(Date.now() * 0.0008) + 1) / 2;
            for (let a = 0; a < particlesRef.current.length; a++) {
                for (let b = a; b < particlesRef.current.length; b++) {
                    const particleA = particlesRef.current[a];
                    const particleB = particlesRef.current[b];
                    const distance = Math.sqrt((particleA.x - particleB.x) ** 2 + (particleA.y - particleB.y) ** 2);

                    if (distance < config.connectionDistance) {
                        const opacity = 1 - (distance / config.connectionDistance);
                        const avgZ = (particleA.z + particleB.z) / 2;
                        ctx.strokeStyle = alpha(config.primaryColor, opacity * 0.9 * avgZ * (0.5 + pulse * 0.5));
                        ctx.lineWidth = 0.5 + 1 * avgZ;
                        ctx.beginPath();
                        ctx.moveTo(particleA.x, particleA.y);
                        ctx.lineTo(particleB.x, particleB.y);
                        ctx.stroke();

                        if (particleA.isFiring && particleA.fireTarget === particleB) {
                            drawPulse(particleA, particleB, particleA.fireProgress);
                        } else if (particleB.isFiring && particleB.fireTarget === particleA) {
                            drawPulse(particleB, particleA, particleB.fireProgress);
                        }
                    }
                }
            }
        };

        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particlesRef.current.forEach(particle => {
                if (Math.random() < config.fireChance) particle.fire();
                particle.update();
                particle.draw();
            });
            connect();
            animationFrameId.current = requestAnimationFrame(animate);
        };

        init();
        animate();
    }, [theme]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        let width = canvas.offsetWidth;
        let height = canvas.offsetHeight;

        const setupCanvas = () => {
            width = canvas.offsetWidth;
            height = canvas.offsetHeight;
            canvas.width = width * window.devicePixelRatio;
            canvas.height = height * window.devicePixelRatio;
            ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        };
        const handleMouseMove = (event) => { mouse.current.x = event.clientX; mouse.current.y = event.clientY; };
        const handleMouseOut = () => { mouse.current.x = null; mouse.current.y = null; };
        const handleClick = (event) => {
            const clickRadius = 150;
            particlesRef.current.forEach(particle => {
                const dx = particle.x - event.clientX;
                const dy = particle.y - event.clientY;
                if (Math.sqrt(dx * dx + dy * dy) < clickRadius) {
                    particle.fire();
                }
            });
        };
        let resizeTimer;
        const handleResize = () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                cancelAnimationFrame(animationFrameId.current);
                setupCanvas();
                runAnimation(canvas, ctx, width, height);
            }, 150);
        };
        
        window.addEventListener('resize', handleResize);
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseout', handleMouseOut);
        window.addEventListener('click', handleClick);

        setupCanvas();
        runAnimation(canvas, ctx, width, height);

        return () => {
            cancelAnimationFrame(animationFrameId.current);
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseout', handleMouseOut);
            window.removeEventListener('click', handleClick);
        };
    }, [theme, runAnimation]);

    return (
        <Box
            sx={{
                position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                zIndex: -1,
                background: theme.palette.background.default
            }}
        >
            <canvas
                ref={canvasRef}
                style={{ width: '100%', height: '100%', display: 'block' }}
            />
        </Box>
    );
};

export default BrainNetworkBackground;