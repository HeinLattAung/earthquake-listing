const today = new Date();
const startDate = new Date();
startDate.setDate(today.getDate() - 30);

const formattedStartDate = startDate.toISOString().split('T')[0];
const formattedEndDate = today.toISOString().split('T')[0];

const url = `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=${formattedStartDate}&endtime=${formattedEndDate}&minmagnitude=0.1&minlatitude=9.5&maxlatitude=28.5&minlongitude=92.0&maxlongitude=101.5`;

function getMagClass(mag) {
    if (mag >= 6) return 'mag-extreme';
    if (mag >= 4.5) return 'mag-high';
    if (mag >= 2.5) return 'mag-medium';
    return 'mag-low';
}

function formatTime(timestamp) {
    const date = new Date(timestamp);
    const options = {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    };
    return date.toLocaleString(undefined, options);
}

fetch(url)
    .then(response => response.json())
    .then(data => {
        const tbody = document.getElementById('earthquake-data');
        const loading = document.getElementById('loading');
        const dataContainer = document.getElementById('data-container');

        loading.style.display = 'none';
        dataContainer.style.display = 'block';

        // Filter to only Myanmar/Burma earthquakes
        const features = (data.features || []).filter(f => {
            const place = (f.properties.place || '').toLowerCase();
            return place.includes('myanmar') || place.includes('burma');
        });

        if (features.length > 0) {
            // Update stats
            const mags = features.map(f => f.properties.mag).filter(m => m != null);
            document.getElementById('total-count').textContent = features.length;
            document.getElementById('max-mag').textContent = Math.max(...mags).toFixed(1);
            document.getElementById('avg-mag').textContent = (mags.reduce((a, b) => a + b, 0) / mags.length).toFixed(1);

            // Build rows
            tbody.innerHTML = features.map((feature, i) => {
                const place = feature.properties.place || 'Unknown location';
                const mag = feature.properties.mag ?? 0;
                const time = formatTime(feature.properties.time);
                const magClass = getMagClass(mag);

                return `<tr style="animation: fadeUp 0.3s ease-out ${i * 0.02}s both">
                    <td>${place}</td>
                    <td>${time}</td>
                    <td><span class="mag-badge ${magClass}">${mag.toFixed(1)}</span></td>
                </tr>`;
            }).join('');
        } else {
            tbody.innerHTML = `<tr><td colspan="3" class="empty-state">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <circle cx="12" cy="12" r="10"/><path d="M8 15h8M9 9h.01M15 9h.01"/>
                </svg>
                <p>No earthquakes found in the given area.</p>
            </td></tr>`;
        }
    })
    .catch(error => {
        console.error('Error fetching earthquake data:', error);
        document.getElementById('loading').style.display = 'none';
        document.getElementById('data-container').style.display = 'block';
        document.getElementById('earthquake-data').innerHTML = `<tr><td colspan="3" class="empty-state">
            <p>Failed to load earthquake data. Please try again later.</p>
        </td></tr>`;
    });
