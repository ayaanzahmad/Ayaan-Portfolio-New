"use client";

import { useEffect, useRef } from "react";

interface TrailPoint {
    x: number;
    y: number;
    id: number;
    timestamp: number;
}

export default function CursorTrail() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const cursorRef = useRef<HTMLDivElement>(null);
    const glowRef = useRef<HTMLDivElement>(null);
    const trailRef = useRef<TrailPoint[]>([]);

    // Use a ref to track if component is mounted to avoid setting state on unmounted component
    // though we aren't using state, but good for cleanup
    const requestRef = useRef<number>(0);

    useEffect(() => {
        let pointId = 0;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");

        if (!canvas || !ctx) return;

        // Initialize canvas size
        const resizeCanvas = () => {
            const dpr = window.devicePixelRatio || 1;
            canvas.width = window.innerWidth * dpr;
            canvas.height = window.innerHeight * dpr;
            ctx.scale(dpr, dpr);
            canvas.style.width = `${window.innerWidth}px`;
            canvas.style.height = `${window.innerHeight}px`;
        };
        resizeCanvas();
        window.addEventListener("resize", resizeCanvas);

        const handleMouseMove = (e: MouseEvent) => {
            // Update cursor and glow positions directly
            if (cursorRef.current) {
                cursorRef.current.style.left = `${e.clientX}px`;
                cursorRef.current.style.top = `${e.clientY}px`;
            }
            if (glowRef.current) {
                glowRef.current.style.left = `${e.clientX}px`;
                glowRef.current.style.top = `${e.clientY}px`;
            }

            // Add point to trail
            const newPoint = {
                x: e.clientX,
                y: e.clientY,
                id: pointId++,
                timestamp: Date.now()
            };

            // Keep a buffer of points. Original code kept last 30.
            // We'll keep slightly more to be safe with the time-based filtering
            const currentTrail = trailRef.current;
            trailRef.current = [...currentTrail.slice(-30), newPoint];
        };

        const drawFlourish = (
            ctx: CanvasRenderingContext2D,
            x: number,
            y: number,
            scale: number,
            rotation: number,
            opacity: number
        ) => {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(rotation * Math.PI / 180);
            ctx.scale(scale, scale);
            ctx.globalAlpha = opacity;

            // Draw centered at 0,0. Original SVG is 40x40, centered at 20,20.
            // We translate by -20, -20.
            ctx.translate(-20, -20);

            // Path: M20,10 Q30,10 30,20 Q30,30 20,30 Q15,30 15,25 Q15,22 18,22 Q20,22 20,24
            ctx.beginPath();
            ctx.moveTo(20, 10);
            ctx.quadraticCurveTo(30, 10, 30, 20);
            ctx.quadraticCurveTo(30, 30, 20, 30);
            ctx.quadraticCurveTo(15, 30, 15, 25);
            ctx.quadraticCurveTo(15, 22, 18, 22);
            ctx.quadraticCurveTo(20, 22, 20, 24);
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = "#A78BFA";
            ctx.stroke();

            // Circles
            // cx="20" cy="20" r="3" fill="#EAEAEA" opacity="0.6"
            ctx.beginPath();
            ctx.arc(20, 20, 3, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(234, 234, 234, 0.6)"; // #EAEAEA is 234,234,234
            ctx.fill();

            // cx="25" cy="15" r="1.5" fill="#A78BFA"
            ctx.beginPath();
            ctx.arc(25, 15, 1.5, 0, Math.PI * 2);
            ctx.fillStyle = "#A78BFA";
            ctx.fill();

            // cx="15" cy="25" r="1.5" fill="#A78BFA"
            ctx.beginPath();
            ctx.arc(15, 25, 1.5, 0, Math.PI * 2);
            ctx.fillStyle = "#A78BFA";
            ctx.fill();

            ctx.restore();
        };

        const animate = () => {
            const now = Date.now();

            // Filter old points
            trailRef.current = trailRef.current.filter(p => now - p.timestamp < 1500);

            // Clear canvas
            // Use clearRect with logical coordinates (since we scaled by dpr)
            ctx.clearRect(0, 0, canvas.width / (window.devicePixelRatio || 1), canvas.height / (window.devicePixelRatio || 1));

            const trail = trailRef.current;

            // Draw trail
            for (let i = 1; i < trail.length; i++) {
                const point = trail[i];
                const prevPoint = trail[i - 1];
                const age = now - point.timestamp;

                // Original logic: opacity = Math.max(0, 1 - age / 1500);
                const opacity = Math.max(0, 1 - age / 1500);
                // Original logic: scale = 0.5 + (1 - age / 1500) * 0.5;
                const scale = 0.5 + (1 - age / 1500) * 0.5;

                // Draw Curve
                // The original code drew the curve relative to a bounding box.
                // Global coordinates logic:
                // Start: prevPoint
                // End: point
                // Control: (prevPoint + point)/2 + offset
                // X Control: (prev.x + point.x)/2 + 20
                // Y Control: (prev.y + point.y)/2 - 20

                const controlX = (prevPoint.x + point.x) / 2 + 20;
                const controlY = (prevPoint.y + point.y) / 2 - 20;

                ctx.beginPath();
                ctx.moveTo(prevPoint.x, prevPoint.y);
                ctx.quadraticCurveTo(controlX, controlY, point.x, point.y);
                ctx.strokeStyle = "#EAEAEA";
                ctx.lineWidth = 2;
                ctx.lineCap = "round";
                ctx.globalAlpha = opacity * 0.6; // Original had opacity * 0.6
                ctx.stroke();

                // Draw Flourish
                // Original: index % 3 === 0
                // We use the current array index i
                if (i % 3 === 0) {
                    drawFlourish(ctx, point.x, point.y, scale, i * 45, opacity);
                }
            }

            requestRef.current = requestAnimationFrame(animate);
        };

        window.addEventListener("mousemove", handleMouseMove);
        requestRef.current = requestAnimationFrame(animate);

        return () => {
            window.removeEventListener("mousemove", handleMouseMove);
            window.removeEventListener("resize", resizeCanvas);
            cancelAnimationFrame(requestRef.current);
        };
    }, []);

    return (
        <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
            <canvas
                ref={canvasRef}
                className="absolute inset-0 block"
            />

            {/* Main cursor ornament - updated via ref */}
            <div
                ref={cursorRef}
                className="absolute transition-all duration-100"
                style={{
                    left: 0,
                    top: 0,
                    transform: "translate(-50%, -50%)",
                }}
            >
                <svg width="50" height="50" viewBox="0 0 50 50">
                    <path
                        d="M25,15 Q30,15 32,20 Q34,25 30,28 Q25,31 25,25 Q25,20 28,18"
                        stroke="#EAEAEA"
                        strokeWidth="2"
                        fill="none"
                    />
                    <path
                        d="M25,15 Q20,15 18,20 Q16,25 20,28 Q25,31 25,25 Q25,20 22,18"
                        stroke="#EAEAEA"
                        strokeWidth="2"
                        fill="none"
                    />
                    <circle cx="25" cy="25" r="4" fill="#A78BFA" opacity="0.8" />
                    <circle cx="25" cy="25" r="7" stroke="#EAEAEA" strokeWidth="1" fill="none" opacity="0.5" />

                    <circle cx="25" cy="15" r="1.5" fill="#EAEAEA" />
                    <circle cx="35" cy="25" r="1.5" fill="#EAEAEA" />
                    <circle cx="25" cy="35" r="1.5" fill="#EAEAEA" />
                    <circle cx="15" cy="25" r="1.5" fill="#EAEAEA" />
                </svg>
            </div>

            {/* Ambient glow - updated via ref */}
            <div
                ref={glowRef}
                className="absolute w-96 h-96 -translate-x-1/2 -translate-y-1/2 transition-all duration-200"
                style={{
                    left: 0,
                    top: 0,
                    background: "radial-gradient(circle, rgba(129, 140, 248, 0.15), transparent 70%)",
                }}
            />
        </div>
    );
}
