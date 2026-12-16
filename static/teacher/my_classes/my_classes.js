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

    all_my_classes = resp['classes'];
}


function renderMyClasses() {
    let classes = all_my_classes;

    let result = '<p>Мои классы</p>';

    if (classes.length == 0) {
        result = '<p>У вас пока нет созданных классов</p>';
    }
    else {

        for (let classs of classes) {
            let s = `<div class="classs">
                    <p>${classs['class_name']}</p>
                    <img src='/static/teacher/my_classes/trashbin.png' onclick="removeClass(${classs['class_id']})" width=10>
                    <p>айди ${classs['class_id']}</p>
                    <input type="text" id="form-${classs['class_id']}" placeholder="Логин соучителя (Enter)"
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
                                <img src='/static/teacher/my_classes/trashbin.png' onclick="removeStudent('${student['id']}', ${classs['class_id']})" width=10>
                            </td>
                        </tr>`
            }
            
            table += '</table>';

            if (students.length == 0) {
                table = '<p>В этом классе пока нет учеников</p>'
            }

            s += table + '</div>';

            result += s
        }
    }

    document.querySelector('.my_classes').innerHTML = result;
}

async function removeStudent(student_id, class_id) {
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

    for (let classs_num in all_my_classes) {
        let classs = all_my_classes[classs_num];
        if (classs['class_id'] == class_id) {
            let students = classs['students'];
            for (let student_num in students) {
                let student = students[student_num];
                if (student['id'] == student_id) {
                    all_my_classes[classs_num]['students'].splice(student_num, 1);
                    break;
                }
            }
        } 
    }

    renderMyClasses();
}


async function removeClass(class_id) {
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

    for (let classs_num in all_my_classes) {
        let classs = all_my_classes[classs_num];
        if (classs['class_id'] == class_id) {
            all_my_classes.splice(classs_num, 1);
            break;
        } 
    }

    renderMyClasses();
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
        addMessage('Соучитель был добавлен успешно', class_id);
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

    all_co_classes = resp['classes'];
}


function renderCoClasses() {
    let classes = all_co_classes;

    let result = '<p>Классы, где я - соучитель</p>';

    if (classes.length == 0) {
        result = '<p>Вы пока нигде не состоите в соучителях</p>';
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

            if (students.length == 0) {
                table = '<p>В этом классе пока нет учеников</p>'
            }


            s += table + '</div>';

            result += s
        }
    }

    document.querySelector('.co_classes').innerHTML = result;
}


function changeToMy(event) {
    if (event) {
        event.preventDefault();
    }

    removeSuccessMessageIfExists();

    document.querySelector('.co_classes').innerHTML = '';

    renderMyClasses();
}


function changeToCo(event) {
    if (event) {
        event.preventDefault();
    }

    removeSuccessMessageIfExists();

    document.querySelector('.my_classes').innerHTML = '';

    renderCoClasses();
}


async function init_data() {
    await loadMyClasses();
    await loadCoClasses();

    renderMyClasses();
}


function createClass() {
    removeSuccessMessageIfExists();

    let div_content = document.querySelector('.grade').innerHTML;
    if (!div_content) {
        addClassCreation();
    }
    if (div_content) {
        removeClassCreation();
    }
}


function addClassCreation() {
    document.querySelector('.create_class').innerHTML = 'Отменить';


    let elem = document.querySelector('.grade');
    elem.insertAdjacentHTML('afterbegin', `
        <input class='class_name' placeholder='Название класса'>
        <button class='submit_class'>Выложить класс</button>`)
    document.querySelector('.submit_class').addEventListener('click', sendClass);
}


function removeClassCreation() {
    document.querySelector('.create_class').innerHTML = 'Создать класс';

    document.querySelector('.grade').innerHTML = '';
}


async function sendClass() {
    let class_name = document.querySelector('.class_name').value;

    let resp = await fetch(window.location.href, {
    method: "POST",
    body: JSON.stringify({
        'type': 'send_class',
        'name': class_name}),
    headers: {
    'Content-Type': 'application/json'
    },
    }
    );
    resp = await resp.json();
    if (resp['type'] == 'incorData') {
        let error_msg = resp['error_message'];
        let error_p = document.querySelector('.error_message');
        if (error_p) {
            error_p.remove();
        }
        document.querySelector('.grade').insertAdjacentHTML('beforeend', `
            <p class='error_message'>${error_msg}</p>`
        );
    }
    if (resp['type'] == 'success') {
        document.querySelector('.grade').insertAdjacentHTML('beforebegin',
            `<p class='success_message'>Класс с айди ${resp['class_id']} был успешно добавлен</p>`
        )
        await loadMyClasses();
        changeToMy();

        removeClassCreation();
    }
}


function removeSuccessMessageIfExists() {
    let msg = document.querySelector('.success_message')
    if (msg) {
        msg.remove();
    }
}


init_data();


document.querySelector('.create_class').addEventListener('click', createClass);
document.querySelector('#my_classes').addEventListener('click', (event) => changeToMy(event))
document.querySelector('#co_classes').addEventListener('click', (event) => changeToCo(event))
