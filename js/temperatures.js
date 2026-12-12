const thermoSensorsUrl = 'https://thermo-sensor.azurewebsites.net/api/Thermo/6164FB7E';

// Initialize the temperature indicators when the document is ready.
$(function () {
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
