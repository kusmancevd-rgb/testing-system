import { FilesetResolver, FaceLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
import { shuffle } from "https://cdn.jsdelivr.net/npm/es-toolkit/+esm";


let all_questions;
let cheated_chance = 0;
let time_left;
let timerId;
let timerForDevtools;
let cur_state = 'pre';
let timerForCamera;
let questions_loaded = false;
let test_request_send = false;
let timerEye;


const EYE_SIDE_THRESHOLD = 0.55;  // глаза влево/вправо (0..1)
const EYE_UP_THRESHOLD = 0.60;    // глаза вверх (0..1)
const EYE_DOWN_THRESHOLD = 0.68;  // глаза вниз (0..1) — чуть выше из-за положения экрана телефона

const head_right = 0.28;        // поворот головы в одну сторону (прямо ≈ 0.50)
const head_left = 0.72;        // поворот головы в другую сторону
const head_up = 0.42;   // наклон головы вверх (прямо ≈ 0.58–0.62)
const head_down = 0.75; // наклон головы вниз

const MIN_FACE_AREA = 0.02


let faceLandmarker;


let all_attempts = 0;
let failed_attempts = 0;

let is_ai_loaded = false;




async function initEyeTracker() {
    if (faceLandmarker) return;

    const fileset = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );

    faceLandmarker = await FaceLandmarker.createFromOptions(fileset, {
        baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task"
        },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: true
    });

    is_ai_loaded = true;
}


function isLookingAtScreen() {
    const video = document.getElementById('student-camera');

    if (!isCameraActive()) {
        return {'type': 'error'};
    }

    if (!faceLandmarker) {
        return {'type': 'false'};
    }

    // Проверка на то что лицо есть.
    const res = faceLandmarker.detectForVideo(video, performance.now());
    if (!res.faceLandmarks.length) {
        return {'type': 'error'};
    }

    const lm = res.faceLandmarks[0];

    // Проверка на минимальный размер лица
    const area = Math.abs(lm[454].x - lm[234].x) * Math.abs(lm[152].y - lm[10].y);
    if (area < MIN_FACE_AREA) {
        return {'type': 'error'};
    }

    // Голова: влево/вправо (прямо ≈ 0.5) и вверх/вниз (прямо ≈ 0.6)
    const yaw = (lm[1].x - lm[234].x) / (lm[454].x - lm[234].x);
    const pitch = (lm[1].y - lm[10].y) / (lm[152].y - lm[10].y);
    if (yaw < head_right || yaw > head_left || pitch < head_up || pitch > head_down) {
        return {'type': 'false'};
    }

    // Глаза: влево/вправо и вверх/вниз (значения от 0 до 1)
    const shapes = res.faceBlendshapes?.[0]?.categories;
    if (shapes) {
        const eye = (name) => shapes.find(s => s.categoryName === name)?.score || 0;

        const lookLeft  = (eye('eyeLookOutLeft')  + eye('eyeLookInRight')) / 2;
        const lookRight = (eye('eyeLookInLeft')   + eye('eyeLookOutRight')) / 2;
        const lookUp    = (eye('eyeLookUpLeft')   + eye('eyeLookUpRight')) / 2;
        const lookDown  = (eye('eyeLookDownLeft') + eye('eyeLookDownRight')) / 2;

        if (lookLeft > EYE_SIDE_THRESHOLD || lookRight > EYE_SIDE_THRESHOLD || lookUp > EYE_UP_THRESHOLD || lookDown > EYE_DOWN_THRESHOLD) {
            return {'type': 'false'};
        }
    }

    return {'type': 'true'};
}


async function checkEyes() {
    let status = isLookingAtScreen()['type'];

    if (status == 'error') {
        cheated_chance = 1;
        clearInterval(timerEye);
        await sendTest();
        return;
    }

    if (status == 'false') {
        failed_attempts += 1;
    }

    all_attempts += 1;

    cheated_chance = failed_attempts / all_attempts
}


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

        let answers = shuffle(Object.keys(question['answers']));

        for (let answer of answers) {
            let ansId = `answer-${question_key.slice(9)}-${answer.slice(7)}`
            s += `<input type="checkbox" id="${ansId}">`;
            s += `<label class="answer" for="${ansId}">${question['answers'][answer]['answer']}</label>`;
            s += `<br>`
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
                student_answers.push(+answer.slice(7));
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

        alert("Камера успешно подключена. Нажмите 'Начать тест' для начала.")
    } catch {
        alert("Ошибка чтения камеры. Разрешите использование камеры в настройках и попробуйте снова.")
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

    // await startCamera();

    document.querySelector('.start').addEventListener('click', onStart);

    initEyeTracker();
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

    if (!is_ai_loaded) {
        alert("Необходимые файлы все еще загружаются, подождите или перезагрузите страницу")
        return;
    }

    await loadQuestions();

    if (!questions_loaded) {
        return;
    }

    cur_state = 'started';
    document.querySelector('.submittest').addEventListener('click', sendTest);
    timerId = setInterval(decreaseTimer, 1000);
    timerEye = setInterval(checkEyes, 500);

    document.querySelector('.warning').remove();

    timerForCamera = setInterval(checkCamera, 1000);


}


init();
