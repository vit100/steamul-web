const visitorCountUrl = 'https://steamul-pos.azurewebsites.net/Reports/GetVisitorCount';
const thermoSensorsUrl = 'https://thermo-sensor.azurewebsites.net/api/Thermo/6164FB7E';

// Initialize the visitor count and temperature indicators when document is ready.
$(function () {
	const visitorReading = document.getElementById('visitors-reading');
	const visitorCount = document.getElementById('visitors-count');
	const visitorMeter = document.getElementById('visitors-meter');
	const visitorStatus = document.getElementById('visitors-status');

	async function refreshVisitors() {
		try {
			const response = await fetch(visitorCountUrl, {
				method: 'GET',
				cache: 'no-store',
				headers: {
					Accept: 'application/json',
				},
			});
			if (!response.ok) {
				throw new Error('Network response was not ok');
			}
			const { data } = await response.json();
			const count = typeof data === 'string' && /^\d+$/.test(data.trim()) ? Number(data) : data;
			if (!Number.isSafeInteger(count) || count < 0) {
				throw new Error('Invalid visitor count');
			}

			const displayCount = count.toLocaleString('en-CA');
			visitorCount.textContent = displayCount;
			visitorMeter.value = Math.min(count, visitorMeter.max);
			visitorMeter.setAttribute('aria-valuetext', `${displayCount} visitors`);
			visitorReading.hidden = false;
			visitorStatus.hidden = true;
		} catch (error) {
			console.error('Error fetching visitor count:', error);
			visitorReading.hidden = true;
			visitorStatus.hidden = false;
			visitorStatus.textContent = 'Visitor count unavailable';
		}
	}

	refreshVisitors();
	setInterval(refreshVisitors, 180000);

	// Match the Thermo-Sensor dashboard's ranges for each sensor.
	const blueRanges = {
		1: [80, 100],
		6: [90, 100],
		2: [90, 100],
		4: [40, 60],
		5: [90, 100],
	};
	const radials = new Map();
	document.querySelectorAll('.temperature-widget canvas[data-sensor-id]').forEach((canvas) => {
		const sensorId = canvas.dataset.sensorId;
		const label = canvas.parentElement.querySelector('.temperature-reading');
		const [blueMin, blueMax] = blueRanges[sensorId];
		const radial = new steelseries.Radial(canvas.id, {
			gaugeType: steelseries.GaugeType.TYPE4,
			size: 80,
			titleString: canvas.title,
			unitString: '°C',
			minValue: 0,
			maxValue: 140,
			lcdDecimals: 0,
			thresholdVisible: false,
			section: [steelseries.Section(blueMin, blueMax, 'rgba(0, 0, 255, 0.2)')],
			area: [steelseries.Section(100, 125, 'rgba(220, 0, 0, 0.3)')],
		});
		radial.setBackgroundColor(steelseries.BackgroundColor.BROWN);
		radial.setPointerType(steelseries.PointerType.TYPE11);
		radial.setFrameDesign(steelseries.FrameDesign.GLOSSY_METAL);
		radials.set(sensorId, { radial, label });
	});

	function refreshTemperatures() {
		$.ajax({
			url: thermoSensorsUrl,
			cache: false,
			data: { id: Array.from(radials.keys()) },
			traditional: true,
			success: function (data) {
				const readings = Array.isArray(data) ? data : [];
				for (const [sensorId, { radial, label }] of radials) {
					const reading = readings.find((point) => String(point?.id) === sensorId);
					const value = reading?.v;
					const temperature = typeof value === 'string' && value.trim() ? Number(value) : value;
					const alive = reading?.alive === true && Number.isFinite(temperature);
					if (alive) radial.setValueAnimated(temperature);
					label.textContent = alive ? `${Math.round(temperature)} °C` : 'Unavailable';
					radial.setBackgroundColor(alive ? steelseries.BackgroundColor.BROWN : steelseries.BackgroundColor.BLACK);
					radial.setFrameDesign(alive ? steelseries.FrameDesign.GLOSSY_METAL : steelseries.FrameDesign.BLACK_METAL);
					radial.setThreshold(alive ? 200 : -200);
				}
			},
			error: function () {
				for (const { label } of radials.values()) {
					label.textContent = 'Unavailable';
				}
			},
		});
	}

	refreshTemperatures();
	setInterval(refreshTemperatures, 180000);
});
