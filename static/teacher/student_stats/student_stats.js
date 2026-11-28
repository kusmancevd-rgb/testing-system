let testData = [];


async function loadTestsInfo() {
    let resp = await fetch(window.location.href, {
        method: "POST", 
        body: JSON.stringify({'type': 'load_test_info'}),
        headers: {
        'Content-Type': 'application/json'
        }, 
    }
    );
    resp = await resp.json();

    if (resp['type'] == 'success') {
        testData = resp['data'];

        if (testData.length == 0) {
            document.querySelector('.tests').insertAdjacentHTML('afterbegin', 
                `<p class='error'>Ученик пока не выполнил ваших тестов</p>`
            );
            return;
        }
        renderTestResults();
        renderGraph();
    }
}


function renderTestResults() {
    let table = `<table>
                    <tr>
                        <th>Айди теста</th>
                        <th>Название теста</th>
                        <th>Балл</th>
                        <th>Дата сдачи</th>
                    </tr>`
    for (let test of testData) {
        table += `<tr>
                    <td>${test['id']}</td>
                    <td>${test['name']}</td>
                    <td>${test['score']}/${test['max_score']}</td>
                    <td>${test['time']}</td>
                </tr>
                `;
        
    }
    table += `</table>`


    document.querySelector('.tests').insertAdjacentHTML('afterbegin', table);
}


function renderGraph() {
    let sorted_data = testData.toReversed();

    let chartData = sorted_data.map(solution => ({
        x: solution['time'],
        y: solution['score'] / solution['max_score'] * 100
    }));

    let times = chartData.map(p => new Date(p.x).getTime());
    let min = Math.min(...times) - 86400000;
    let max = Math.max(...times) + 86400000;

    const ctx = document.getElementById('graph').getContext('2d');

    new Chart(ctx, {
        type: 'line',
        data: {
            datasets: [{
                label: 'Процент выполнения',
                data: chartData,

                borderColor: '#2196F3',
                backgroundColor: 'rgba(33, 150, 243, 0.15)', 
                pointRadius: 7,
                pointHoverRadius: 9, 
                pointBackgroundColor: '#fff',
                pointBorderColor: '#2196F3',
                pointBorderWidth: 2,
            }]
        },
        options: {
            scales: {
                x: {
                    type: 'time',
                    min: min,
                    max: max,
                    time: {
                        unit: 'day',
                        displayFormats: { day: 'dd.MM' }
                    },
                    ticks: {
                        source: 'data',
                        autoSkip: false,
                        font: { size: 12 }
                    },
                    title: {
                        display: true,
                        text: 'Дата',
                        font: { size: 14, weight: 'bold' }
                    }
                },
                y: {
                    min: 0,
                    max: 110,
                    ticks: {
                        stepSize: 25,
                        callback: function(value) {
                                if (value > 100) return null;
                                return value + '%';},
                        font: { size: 12 }
                    },
                    title: {
                        display: true,
                        text: 'Процент выполнения',
                        font: { size: 14, weight: 'bold' }
                    }
                }
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: { font: { size: 13 } }
                },
                tooltip: {
                    callbacks: {
                        label: ctx => ` ${ctx.parsed.y.toFixed(1)}%`
                    }
                }
            }
        }
    });
}


loadTestsInfo();
