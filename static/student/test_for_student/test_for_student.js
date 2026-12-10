let all_questions;
let cheated_chance = 0;
let time_left;
let timerId;
let timerForDevtools;
let cur_state = 'pre';
let timerForCamera;
let questions_loaded = false;
let test_request_send = false;


async function loadQuestions() {
    console.log(window.location.href);
    let resp = await fetch(
        window.location.href,
        {
            method: 'POST',
            body: JSON.stringify({'type': 'get_test_info'}),
            headers: {
                'Content-Type': 'application/json'
        }
        }

    );

    resp = await resp.json();

    if (resp['type'] != 'success') {
        window.location.href = '/student'
        questions_loaded = false;
        return;
    }


    let questions = resp['test'];

    all_questions = questions;

    let result = '';

    for (let question_key of Object.keys(questions)) {
        let s = '<div class="question">';

        s += `<span class=number>${question_key.slice(9)}</span>`;
        let question = questions[question_key];

        s += `<span class=question_text>${question['question']}</span>`;
        s += "<br>";

        if (question['image']) {
            s += `<img class='image' src=${question['image']}></img>`;
            s += "<br>";
        }

        for (let answer of Object.keys(question['answers'])) {
            s += `<input type="checkbox" id='answer-${question_key.slice(9)}-${answer.slice(7)}'>`;
            s += `<span class=answer>${question['answers'][answer]['answer']}</span>`;
            s += "<br>";
        }

        result += s;
        result += '</div>';
    }

    let max_time = resp['max_time'];
    time_left = max_time * 60;

    document.querySelector('.testdescription').insertAdjacentHTML('afterend', 
        `<p class="time">${time_left}</p>`
    );

    document.querySelector('.start').remove();
    document.querySelector('.questions').insertAdjacentHTML('afterbegin', result);
    document.querySelector('body').insertAdjacentHTML('beforeend', `
        <button class="submittest">Отправить тест</button>
        `)
    
    questions_loaded = true;
}


function createAnswerList() {
    let solutions = {};
    for (let question_key of Object.keys(all_questions)) {
        let student_answers = [];
        let answers = all_questions[question_key]['answers'];
        for (let answer of Object.keys(answers)) {
            let id = `answer-${question_key.slice(9)}-${answer.slice(7)}`;
            let is_checked = document.querySelector('#' + id).checked;
            if (is_checked) {
                student_answers.push(answer.slice(7));
            }
        }
        solutions[question_key] = student_answers;
    }

    return solutions;
}


async function sendTest() {
    if (test_request_send) {
        return;
    }

    test_request_send = true;

    let resp = await fetch(
        window.location.href,
        {
            method: 'POST',
            body: JSON.stringify(
                {
                    'type': 'send_test',
                    'test': createAnswerList(),
                    'cheated_chance': cheated_chance
                }
        ),
            headers: {
                'Content-Type': 'application/json'
        }
        }

    );

    resp = await resp.json();

    if (resp['type'] == 'success') {
        window.location.href = resp['url']
        return;
    } else {
        test_request_send = false;
    }
}


async function decreaseTimer() {
    time_left -= 1;

    document.querySelector('.time').innerText = time_left;

    if (time_left == 0) {
        clearInterval(timerId);
        await sendTest();
    }

}


async function onVkladkaChange() {
    if (document.hidden) {
        if (cur_state == 'pre') {
            window.location.href = '/student';
            return;
        }

        if (cur_state == 'started') {
            cheated_chance = 1;
            clearInterval(timerForDevtools);
            await sendTest();
        }
    }
}


function checkMobile() {
    let user_agent = navigator.userAgent;

    let is_mobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(user_agent) && navigator.maxTouchPoints > 0 && window.innerWidth < 768

    return is_mobile;
}


async function checkDevtoolsOpened() {
    let widthDiff = window.outerWidth - window.innerWidth;
    let heightDiff = window.outerHeight - window.innerHeight;

    if (widthDiff > 160 || heightDiff > 500) {
        if (cur_state == 'pre') {
            window.location.href = '/student';
            clearInterval(timerForDevtools);
            return;
        }

        if (cur_state == 'started') {
            cheated_chance = 1;
            clearInterval(timerForDevtools);
            await sendTest();
        }
    }

}


async function startCamera() {
    
    const videoElement = document.getElementById('student-camera');

    try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            audio: false,
            video: { facingMode: 'user' }
        });

        videoElement.srcObject = stream;
    } catch {
        return;
    }
}


function isCameraActive() {
    const video = document.getElementById('student-camera');
    if (!video) return false;

    const stream = video.srcObject;
    if (!stream || !stream.active) return false;

    const track = stream.getVideoTracks()[0];
    if (!track) return false;

    const trackOk =
        track.readyState === 'live' &&
        track.enabled &&
        !track.muted;

    const videoOk =
        video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        !video.paused &&
        !video.ended &&
        video.videoWidth > 0 &&
        video.videoHeight > 0;

    return trackOk && videoOk;
}


async function init() {
    // await loadQuestions();


    // document.querySelector('.submittest').addEventListener('click', sendTest);
    // timerId = setInterval(decreaseTimer, 1000);

    document.addEventListener('visibilitychange', onVkladkaChange)
    timerForDevtools = setInterval(checkDevtoolsOpened, 500);

    await startCamera();

    document.querySelector('.start').addEventListener('click', onStart);
}


async function checkCamera() {
    // После начала теста.
    if (!isCameraActive()) {
        cheated_chance = 1;
        clearInterval(timerForCamera);
        await sendTest();
    }
}


async function onStart() {
    if (!checkMobile()) {
        alert("Ваше устройство не подходит для сдачи теста!");
        return;
    }

    if (!isCameraActive()) {
        await startCamera();
        return;
    }

    await loadQuestions();

    if (!questions_loaded) {
        return;
    }

    cur_state = 'started';
    document.querySelector('.submittest').addEventListener('click', sendTest);
    timerId = setInterval(decreaseTimer, 1000);

    timerForCamera = setInterval(checkCamera, 1000);
}


init();
