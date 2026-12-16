let all_solutions;


async function loadSolutions() {
    let resp = await fetch(
        window.location.href,
        {
            method: 'POST',
            body: JSON.stringify({'type': 'load_solutions'}),
            headers: {
                'Content-Type': 'application/json'
        }
        }

    );

    resp = await resp.json();
    
    if (resp['type'] != 'success') {
        return;
    }

    let solutions = resp['solutions'];

    all_solutions = solutions;

    insertGrades();
    renderSolutions(solutions);
}


function renderSolutions(solutions) {
    let result;

    if (solutions.length == 0) {
        result = 'У этого теста пока нет решений';
    } else {
        result = `<table class='table'>
                    <tr>
                        <th>Класс</th>
                        <th>Username</th>
                        <th>Имя</th>
                        <th>Балл</th>
                        <th>Списано</th>
                        <th>Время выполнения</th>
                        <th>Сдана</th>
                    </tr>`;
        
        
        for (let solution of solutions) {
            result += `<tr>
                        <td>${solution['grade']}</td>
                        <td>${solution['student_id']}</td>
                        <td><a href="/teacher/solution/${solution['id']}">${solution['name']}</a></td>
                        <td>${solution['score']}</td>
                        <td>${solution['cheated']}</td>
                        <td>${solution['time']}</td>
                        <td>${solution['submitted_time']}</td>
                    </tr>`;
        }
        
        result += '</table>';
    }

    let solutions_div = document.querySelector('.solutions');
    solutions_div.innerHTML = result;
}


function onGradeChange(grade_id) {
    let result = [];

    if (grade_id == 'all') {
        result = all_solutions;
    } else {
        for (let solution of all_solutions) {
            if (solution['grade_id'] == grade_id) {
                result.push(solution);
            }
        }
    }
    renderSolutions(result);
}


function insertGrades() {
    let selector = document.querySelector('.grade');
    let added_grades = [];

    for (let solution of all_solutions) {
        let grade = solution['grade']
        let grade_id = solution['grade_id']
        if (!added_grades.includes(grade_id)) {
            added_grades.push(grade_id);

            let grade_id_insertion = '';

            if (grade_id == 1) {
                grade_id_insertion = ''
            } else {
                grade_id_insertion = ` (id=${grade_id})`
            }

            selector.insertAdjacentHTML('beforeend',
                `<option value="${grade_id}">${grade}${grade_id_insertion}</option>`
            );
        }
    }
}


async function sendClassAssignment(event) {
    event.preventDefault();
    let class_id = document.querySelector('.class_id_input').value;

    let resp = await fetch(
        window.location.href,
        {
            method: 'POST',
            body: JSON.stringify(
                {'type': 'send_class_assignment',
                 'class_id': class_id}
                ),
            headers: {
                'Content-Type': 'application/json'
        }
        }
    );

    resp = await resp.json();

    deleteMessageIfExists();

    if (resp['type'] == 'incorData') {
        document.querySelector('.class_id_form').insertAdjacentHTML('afterend', 
            `<p class='message'>${resp['error_message']}</p>`
        )
    }

    if (resp['type'] == 'success') {
        document.querySelector('.class_id_form').insertAdjacentHTML('afterend', 
            `<p class='message'>Классу с айди ${class_id} был задан этот тест</p>`);
    }
}


function deleteMessageIfExists() {
    let msg = document.querySelector('.message');
    if (msg) {
        msg.remove();
    }
}


loadSolutions();
document.querySelector('.grade').addEventListener('change', (event) => onGradeChange(event.target.value));
document.querySelector('.class_id_form').addEventListener('submit', (event) => sendClassAssignment(event))