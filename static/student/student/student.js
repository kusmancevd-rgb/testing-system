let all_assignments = [];


async function handleInput(event) {
    event.preventDefault()

    let resp = await sendResponse();

    if (resp['type'] == 'success') {
        window.location.href = resp['url'];
        return;
    }

    if (resp['type'] == 'alreadyCompleted') {
        let error_message = document.querySelector('.error');

        if (error_message) {
            error_message.remove();
        }

        document.querySelector('.input_test').insertAdjacentHTML('afterend',
            `<p class="error">Вы уше прошли этот тест!</p>`
        );
    }

    if (resp['type'] == 'nan') {
        let error_message = document.querySelector('.error');

        if (error_message) {
            error_message.remove();
        }

        document.querySelector('.input_test').insertAdjacentHTML('afterend',
            `<p class="error">Введите верный номер теста</p>`
        );
    }
}


async function sendResponse() {
    let value = document.querySelector('.input').value;

    let resp = await fetch(window.location.href, {
        method: "POST", 
        body: JSON.stringify(
            {'type': 'load_test',
             'id': value}
            ),
        headers: {
        'Content-Type': 'application/json'
        }, 
    }
    );
    resp = await resp.json();

    return resp;
}


async function loadClassAssingments() {
    let resp = await fetch('/student', {
        method: "POST", 
        body: JSON.stringify(
            {'type': 'load_class_assignment'}
            ),
        headers: {
        'Content-Type': 'application/json'
        }, 
    }
    );
    resp = await resp.json();

    if (resp['type'] == 'success') {
        let assignments = resp['assignments'];
        
        all_assignments = assignments;
        renderAssignments(assignments);
    }
}


function renderAssignments(assignments) {
    document.querySelector('.assignments').innerHTML = '';

    let result = '';
    if (assignments.length == 0) {
        result = 'Вам пока не задали тестов'
    } else {
        for (let assignment of assignments) {
            result += `
                    <a href='/student/test/${assignment['test_id']}'>
                    <div class='assignment'>
                    <p>${assignment['test_name']}</p>
                    <p>${assignment['test_description']}</p>
                    </div>
                    </a>`
        } 
    }

    document.querySelector('.assignments').innerHTML = result;
}


function changeOrder(order) {
    if (order == 'oldest') {
        renderAssignments(all_assignments);
    }
    if (order == 'newest') {
        let reversed_assignments = all_assignments.toReversed();
        renderAssignments(reversed_assignments);
    }
    return;
}

document.querySelector('.input_test').addEventListener('submit', (event) => handleInput(event))
loadClassAssingments();
document.querySelector('.order_select').addEventListener('change', (event) => changeOrder(event.target.value));
