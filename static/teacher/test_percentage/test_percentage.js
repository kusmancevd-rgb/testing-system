let all_percentages;
let chart;


async function loadPercentageData() {
    let resp = await fetch(
        window.location.href,
        {
            method: 'POST',
            body: JSON.stringify({'type': 'load_percentage'}),
            headers: {
                'Content-Type': 'application/json'
        }
        }
    );

    resp = await resp.json();

    if (resp['type'] != 'success') {
        return;
    }

    all_percentages = resp['data'];
    if (Object.keys(all_percentages).length) {
        insertGradeData();
    } else {
        document.querySelector('.grade').remove();
    }
}


function insertGradeData() {
    for (let grade_id in all_percentages) {
        document.querySelector('.grade').insertAdjacentHTML('beforeend', 
            `<option value='${grade_id}'>
                ${all_percentages[grade_id]['class_name']} (id=${grade_id})
            </option>`
        )
    }
}


function onGradeChange(grade_id) {
    if (chart) {
        chart.destroy();
    }

    let class_data = all_percentages[grade_id]

    renderChart(class_data);
}


function renderChart(class_data) {
    let labels = Object.keys(class_data['class_data']).map((x) => `№ ${x}`);
    let values = Object.values(class_data['class_data']).map(x => 100 * x);

    let ctx = document.getElementById('graph').getContext('2d');


    chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Процент правильных ответов',
                    data: values,
                    backgroundColor: 'rgba(79, 146, 207, 0.85)',
                    borderColor: 'rgba(79, 146, 207, 1)',
                    hoverBackgroundColor: 'rgba(79, 146, 207, 1)',
                    hoverBorderColor: 'rgba(79, 146, 207, 1)',
                    borderWidth: 1,
                    borderRadius: 6,
                    borderSkipped: 'start',
                    minBarLength: 6,
                    maxBarThickness: 18,
                    categoryPercentage: 0.72,
                    barPercentage: 0.62,
                    grouped: false,
                    order: 1
                },
                {
                    data: labels.map(() => 100),
                    backgroundColor: 'rgba(31, 58, 95, 0.08)',
                    hoverBackgroundColor: 'rgba(31, 58, 95, 0.08)',
                    borderWidth: 0,
                    borderRadius: 6,
                    borderSkipped: false,
                    maxBarThickness: 26,
                    categoryPercentage: 0.72,
                    barPercentage: 1,
                    grouped: false,
                    order: 2
                }
            ]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            interaction: { mode: 'index', axis: 'y', intersect: false },
            plugins: {
                legend: { display: false },
                title: {
                    display: true,
                    text: `Анализ заданий: ${class_data['class_name']}`,
                    font: { size: 18 }
                },
                tooltip: {
                    filter: (item) => item.datasetIndex === 0,
                    callbacks: {
                        label: (item) => ` ${parseFloat(item.parsed.x.toFixed(1))}%`
                    }
                }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        stepSize: 10,
                        callback: (value) => `${value}%`
                    }
                },
                y: {
                    ticks: { autoSkip: false },
                    grid: { display: false }
                }
            }
        }
    });
}


async function initPercentages() {
    await loadPercentageData();

    if (!Object.keys(all_percentages).length) {
        document.querySelector('.percantage').innerHTML = "<p>У этого теста пока нету решений</p>"
    }
    else {
        onGradeChange(Object.keys(all_percentages)[0])
        document.querySelector('.grade').addEventListener('change', (event) => onGradeChange(event.target.value));
    }
}


initPercentages();
