async function sendProfile() {
    let grade = document.querySelector('.grade_input')
    if (grade) {
        grade = grade.value;
    } else {
        grade = '';
    }

    let resp = await fetch(window.location.href, {
        method: "POST", 
        body: JSON.stringify(
            {'type': 'save_profile',
             'data': {
                'name': document.querySelector('.name_input').value,
                'familia': document.querySelector('.familia_input').value,
                'grade': grade
             }}
            ),
        headers: {
        'Content-Type': 'application/json'
        }, 
        }
    );

    resp = await resp.json();

    if (resp['type'] == 'error') {
        deleteErrorMessageIfExists();
        addErrorMessage(resp['text']);
    }

    if (resp['type'] == 'success') {
        window.location.href = resp['url'];
        return;
    }
}


async function logout() {
    let resp = await fetch(window.location.href, {
        method: "POST", 
        body: JSON.stringify(
            {'type': 'logout'}
            ),
        headers: {
        'Content-Type': 'application/json'
        }, 
        }
    );

    resp = await resp.json();

    if (resp['type'] == 'success') {
        window.location.href = resp['url'];
        return;
    }
}


function deleteErrorMessageIfExists() {
    let err_msg = document.querySelector('.error_message');
    if (err_msg) {
        err_msg.remove();
    }
}


function addErrorMessage(text) {
    document.querySelector('.save_button').insertAdjacentHTML('afterend', 
        `<p class='error_message'>${text}</p>`
    );
}


document.querySelector('.save_button').addEventListener('click', sendProfile);
document.querySelector('.logout_button').addEventListener('click', logout);
