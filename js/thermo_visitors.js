const visitorCountUrl = 'https://steamul-pos.azurewebsites.net/Reports/GetVisitorCount';
const thermoSensorsUrl = 'https://thermo-sensor.azurewebsites.net/api/Thermo/6164FB7E';

// Initialize gauge and temperature indicators when document is ready
$(function () {
	// Create visitor gauge with improved configuration
	const visitorGauge = new JustGage({
		id: 'gauge',
		value: 0,
		min: 0,
		max: 150,
		label: 'Visitors now',
		labelFontColor: '#000000',
		hideMinMax: true,
		// Color zones for capacity visualization
		staticZones: [
			{ strokeStyle: '#30B32D', min: 0, max: 130 }, // Green: Normal capacity
			{ strokeStyle: '#FFDD00', min: 130, max: 140 }, // Yellow: High capacity
			{ strokeStyle: '#F03E3E', min: 140, max: 150 }, // Red: Near maximum
		],
		// Improved animation settings
		startAnimationTime: 700,
		refreshAnimationTime: 700,
		counter: true,
	});
	// Fetch visitor count with improved error handling and caching
	(async function () {
		try {
			const response = await fetch(visitorCountUrl, {
				method: 'GET',
				headers: {
					Accept: 'application/json',
					'Cache-Control': 'no-cache',
				},
			});
			if (!response.ok) {
				throw new Error('Network response was not ok');
			}
			const data = await response.json();
			visitorGauge.refresh(data.data);
			$('#gauge').fadeIn(800);
		} catch (error) {
			console.error('Error fetching visitor count:', error);
			$('#gauge').hide();
		}
	})();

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
		radials.set(sensorId, radial);
	});

	function refreshTemperatures() {
		$.ajax({
			url: thermoSensorsUrl,
			cache: false,
			data: { id: Array.from(radials.keys()) },
			traditional: true,
			success: function (data) {
				for (const [sensorId, radial] of radials) {
					const reading = data?.find((point) => String(point.id) === sensorId);
					if (reading) {
						radial.setValueAnimated(reading.v);
					}

					const alive = reading?.alive === true;
					radial.setBackgroundColor(alive ? steelseries.BackgroundColor.BROWN : steelseries.BackgroundColor.BLACK);
					radial.setFrameDesign(alive ? steelseries.FrameDesign.GLOSSY_METAL : steelseries.FrameDesign.BLACK_METAL);
					radial.setThreshold(alive ? 200 : -200);
				}
			},
		});
	}

	refreshTemperatures();
	setInterval(refreshTemperatures, 180000);
});
