let all_my_classes;
let all_co_classes;


async function loadMyClasses() {
    let resp = await fetch(
        window.location.href,
        {
            method: 'POST',
            body: JSON.stringify({'type': 'get_my_classes'}),
            headers: {
                'Content-Type': 'application/json'
        }
        }

    );

    resp = await resp.json();

    if (resp['type'] != 'success') {
        return;
    }

    let classes = resp['classes']

    let result = '';

    if (classes.length == 0) {
        result = 'У вас пока нет созданный классов';
    }
    else {

        for (let classs of classes) {
            let s = `<div class="classs">
                    <p>${classs['class_name']}</p>
                    <img src='/static/teacher/my_classes/trashbin.png' onclick="removeClass(this, ${classs['class_id']})" width=10>
                    <p>айди ${classs['class_id']}</p>
                    <input type="text" id="form-${classs['class_id']}"
                        onkeydown="if(event.key === 'Enter') { addCoTeacher(this.value, ${classs['class_id']}) }">`;
                    
            
            let students = classs['students']

            let table = `<table>
                        <tr>
                            <th>Id</th>
                            <th>Name</th>
                            <th>Familia</th>
                            <th></th>
                        </tr>`
            for (let student of students) {
                table += `<tr>
                            <td><a href='/teacher/student_stats/${student['id']}'>${student['id']}</a></td>
                            <td>${student['name']}</td>
                            <td>${student['familia']}</td>
                            <td>
                                <img src='/static/teacher/my_classes/trashbin.png' onclick="removeStudent(this, '${student['id']}', ${classs['class_id']})" width=10>
                            </td>
                        </tr>`
            }
            
            table += '</table>';

            s += table + '</div>';

            result += s
        }
    }

    all_my_classes = result;
}


async function removeStudent(element, student_id, class_id) {
    let resp = await fetch(
        window.location.href,
        {
            method: 'POST',
            body: JSON.stringify({
                'type': 'delete_user_from_class',
                'student_id': student_id,
                'class_id': class_id
            }),
            headers: {
                'Content-Type': 'application/json'
        }
        }
    );

    resp = await resp.json();

    console.log(resp);

    if (resp['type'] != 'success') {
        return;
    }

    element.closest('tr').remove();
}


async function removeClass(element, class_id) {
    let resp = await fetch(
        window.location.href,
        {
            method: 'POST',
            body: JSON.stringify({
                'type': 'delete_class',
                'class_id': class_id
            }),
            headers: {
                'Content-Type': 'application/json'
        }
        }
    );

    resp = await resp.json();

    console.log(resp);

    if (resp['type'] != 'success') {
        return;
    }

    element.closest('div').remove();
}


async function addCoTeacher(teacher_id, class_id) {
    let resp = await fetch(
        window.location.href,
        {
            method: 'POST',
            body: JSON.stringify({
                'type': 'add_co_teacher',
                'co_teacher_id': teacher_id,
                'class_id': class_id
            }),
            headers: {
                'Content-Type': 'application/json'
        }
        }
    );

    resp = await resp.json();

    if (resp['type'] == 'success') {
        addMessage('Со-Учитель был добавлен успешно', class_id);
    } else {
        addMessage(resp['error_message'], class_id)
    }
}


function addMessage(text, class_id) {
    let prev_msg = document.querySelector('.system_message');
    if (prev_msg) {
        prev_msg.remove();
    }
    document.querySelector(`#form-${class_id}`).insertAdjacentHTML('afterend', 
        `<p class="system_message">${text}</p>`
    );
}


async function loadCoClasses() {
    let resp = await fetch(
        window.location.href,
        {
            method: 'POST',
            body: JSON.stringify({'type': 'load_classes_where_coteacher'}),
            headers: {
                'Content-Type': 'application/json'
        }
        }

    );

    resp = await resp.json();

    if (resp['type'] != 'success') {
        return;
    }

    let classes = resp['classes']

    let result = '';

    if (classes.length == 0) {
        result = 'Вы пока нигде не состоите в соучителях';
    }
    else {

        for (let classs of classes) {
            let s = `<div class="classs">
                    <p>${classs['class_name']}</p>
                    <p>айди ${classs['class_id']}</p>`
                    
            
            let students = classs['students']

            let table = `<table>
                        <tr>
                            <th>Id</th>
                            <th>Name</th>
                            <th>Familia</th>
                        </tr>`
            for (let student of students) {
                table += `<tr>
                            <td><a href='/teacher/student_stats/${student['id']}'>${student['id']}</a></td>
                            <td>${student['name']}</td>
                            <td>${student['familia']}</td>
                        </tr>`
            }
            
            table += '</table>';

            s += table + '</div>';

            result += s
        }
    }

    all_co_classes = result;
}


function changeToMy(event) {
    event.preventDefault();

    document.querySelector('.co_classes').innerHTML = '';

    document.querySelector('.my_classes').innerHTML = '<p>Ваши классы</p>' + all_my_classes;
}


function changeToCo(event) {
    event.preventDefault();

    document.querySelector('.my_classes').innerHTML = '';

    document.querySelector('.co_classes').innerHTML = '<p>Классы, где вы - соучитель</p>' + all_co_classes;
}


async function init_data() {
    await loadMyClasses();
    await loadCoClasses();

    document.querySelector('.my_classes').insertAdjacentHTML('afterbegin', 
    `<p>Ваши классы</p>
    ${all_my_classes}`
    )
}


init_data();


document.querySelector('#my_classes').addEventListener('click', (event) => changeToMy(event))
document.querySelector('#co_classes').addEventListener('click', (event) => changeToCo(event))

