document.addEventListener('DOMContentLoaded', () => {
  const startBtn = document.getElementById('start-btn');
  const canvas = document.getElementById('waveform-canvas');
  const ctx = canvas.getContext('2d');
  
  // High-DPI display support
  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    
    // Redraw initial state if not playing
    if (!animationId) {
      drawInitialState();
    }
  }
  
  window.addEventListener('resize', resizeCanvas);
  
  let audioContext;
  let analyser;
  let dataArray;
  let source;
  let animationId = null;

  function drawInitialState() {
    const rect = canvas.parentElement.getBoundingClientRect();
    ctx.fillStyle = '#001e2b';
    ctx.fillRect(0, 0, rect.width, rect.height);
    
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0, 237, 100, 0.3)'; // Semi-transparent brand-green
    ctx.beginPath();
    ctx.moveTo(0, rect.height / 2);
    ctx.lineTo(rect.width, rect.height / 2);
    ctx.stroke();
  }

  // Initial setup
  resizeCanvas();

  startBtn.addEventListener('click', async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      analyser = audioContext.createAnalyser();
      
      source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      
      // Setup Analyser
      analyser.fftSize = 1024; // Good balance for smooth curves
      analyser.smoothingTimeConstant = 0.85; // Smooth out frequency spikes
      const bufferLength = analyser.frequencyBinCount;
      dataArray = new Uint8Array(bufferLength);
      
      startBtn.classList.add('hidden');
      
      drawWaveform();
    } catch (err) {
      console.error('Error accessing microphone:', err);
      alert('マイクへのアクセスが拒否されたか、エラーが発生しました。');
    }
  });

  function drawWaveform() {
    animationId = requestAnimationFrame(drawWaveform);
    
    // Using frequency data as requested
    analyser.getByteFrequencyData(dataArray);
    
    const rect = canvas.parentElement.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    
    // Clear canvas
    ctx.fillStyle = '#001e2b';
    ctx.fillRect(0, 0, width, height);
    
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#00ed64'; // brand-green
    
    // We'll draw a mirrored, symmetrical waveform representing the frequencies.
    // Human voice is mostly in the lower frequencies, so we focus on the first half.
    const visibleBins = Math.floor(analyser.frequencyBinCount / 2);
    const sliceWidth = width / (visibleBins - 1);
    
    ctx.beginPath();
    
    let x = 0;
    // Draw top half
    for (let i = 0; i < visibleBins; i++) {
      x = i * sliceWidth;
      const v = dataArray[i] / 255.0; // Normalized 0-1
      // Smooth out high-frequency noise at the ends by dampening edges
      const edgeDampen = Math.sin((i / visibleBins) * Math.PI); 
      const yOffset = v * (height / 2) * 0.85 * edgeDampen;
      const y = (height / 2) - yOffset;
      
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    
    // Draw bottom half (mirrored)
    for (let i = visibleBins - 1; i >= 0; i--) {
      x = i * sliceWidth;
      const v = dataArray[i] / 255.0;
      const edgeDampen = Math.sin((i / visibleBins) * Math.PI);
      const yOffset = v * (height / 2) * 0.85 * edgeDampen;
      const y = (height / 2) + yOffset;
      
      ctx.lineTo(x, y);
    }
    
    ctx.closePath();
    
    // Fill with subtle green
    ctx.fillStyle = 'rgba(0, 237, 100, 0.08)';
    ctx.fill();
    ctx.stroke();
  }
});
