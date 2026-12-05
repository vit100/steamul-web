(function () {
	$(function () {
		const weekday = new Intl.DateTimeFormat('en-CA', {
			weekday: 'long',
			timeZone: 'America/Toronto',
		}).format(new Date()).toLowerCase();
		document.querySelector(`#visit-hours #${weekday}`)?.setAttribute('aria-current', 'date');
		const announcement = document.getElementById('popup_down');

		$.get('https://steamul-scheduler.azurewebsites.net/api/scheduleAnnouncement')
			.done(function (d) {
				if (announcement && d?.announcement?.text) {
					$('#messageBody').html(d.announcement.text);
					announcement.showModal();
				}

				if (d && d.schedule) {
					daySchedule('monday', d.schedule.monday);
					daySchedule('tuesday', d.schedule.tuesday);
					daySchedule('wednesday', d.schedule.wednesday);
					daySchedule('thursday', d.schedule.thursday);
					daySchedule('friday', d.schedule.friday);
					daySchedule('saturday', d.schedule.saturday);
					daySchedule('sunday', d.schedule.sunday);
				}
			})
			.fail(function (jqXHR, textStatus, errorThrown) {
				console.error('Error loading schedule announcement:', textStatus, errorThrown);
				$('.schedule-start, .schedule-end').text('—');
				$('.schedule-comment').text('Call for details');
			});
	});

	function daySchedule(day, data) {
		const $row = $('#' + day);

		if (!data) {
			$row.find('.schedule-start, .schedule-end').text('—');
			$row.find('.schedule-comment').text('Call for details');
			return;
		}

		$row.find('.schedule-start').text(data.start || '—');
		$row.find('.schedule-end').text(data.end || '—');
		$row.find('.schedule-comment').text(data.comment || '');
	}
})();
