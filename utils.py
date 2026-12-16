from datetime import datetime

from database import *
import json


'''По большей части преобразование результатов запроса к БД в json'''


def load_solutions(test_id):
    '''
    test_id -> [{name:, mark:, cheated_chance:, time:}, {}, ...]
    '''

    '''solution:
    'question-1: [ans1, ans2, ...], question-2: [ans1, ans2, ...]...'
    '''
    mx_score = calculate_max_ball(test_id)

    resp = get_solution_info_by_test_id(test_id)

    result = []

    for solution in resp:
        student_id = solution[2]
        student_data = get_user(student_id)
        name = student_data[3] + ' ' + student_data[4]

        mark = calculate_mark(json.loads(solution[3]), test_id)
        cheated_chance = solution[5]
        time_in_minutes = round(solution[4])

        result.append({
            'id': solution[0],
            'name': name,
            'score': f'{mark}/{mx_score}',
            'cheated': f'{round(cheated_chance * 100)}%',
            'time': f'{time_in_minutes // 60}ч {time_in_minutes % 60}мин' if time_in_minutes >= 60 else f'{time_in_minutes % 60}мин',
            'grade': get_grade_name_by_id(student_data[5]),
            'submitted_time': solution[6],
            'grade_id': student_data[5],
            'student_id': student_id
        })

    return result


def calculate_mark(solution, test_id):
    '''solution:
        'question-1: [ans1, ans2, ...], question-2: [ans1, ans2, ...]...'
    '''

    '''questions
     {question-1: {......, answers: {answer-1: {}, answer-2: {}}}, question-2: {......, answers: {answer-1: {}, answer-2: {}}}}
     '''

    questions = get_param_of_test(test_id)

    questions = json.loads(questions[5])

    score = 0

    for question_key, question in questions.items():
        incorrect_answers = []
        correct_answers = []
        all_answers = []
        answers = question['answers']
        for key, value in answers.items():
            answer_id = int(key[7:])
            is_correct = int(value['is_correct'])
            if not is_correct:
                incorrect_answers.append(answer_id)
            else:
                correct_answers.append(answer_id)
            all_answers.append(answer_id)

        user_answers = solution[question_key]
        user_answers = [int(elem) for elem in user_answers]

        score_for_question = calculate_corectness(all_answers, incorrect_answers, correct_answers, user_answers)

        score += score_for_question * int(question['max_score'])

    return int(score)


def calculate_corectness(all_answers, incorrect_answers, correct_answers, user_answers):
    print(all_answers, incorrect_answers, correct_answers, user_answers)
    score = len(correct_answers)

    for answer in all_answers:
        if (answer in correct_answers and answer not in user_answers) or (answer in incorrect_answers and answer in user_answers):
            score -= 1

    if len(correct_answers) == 0:
        if len(user_answers) == 0:
            return 1
        return 0

    score = score / len(correct_answers)

    return max(score, 0)


def calculate_max_ball(test_id):
    test_info = get_param_of_test(test_id)[5]
    test_info = json.loads(test_info)

    mx_score = 0
    for key, value in test_info.items():
        mx_score += int(value['max_score'])

    return mx_score


def get_answers(solution_id):
    '''
    solution_id ->
    {question-1: {correct: [], student: []}, question-2: {...}, ...}
    '''
    res = get_info_of_solution(solution_id)
    student_solutions = json.loads(res[3])

    test_id = res[1]

    test_info = get_param_of_test(test_id)
    questions = json.loads(test_info[5])

    result = {}

    for question_key, question_value in questions.items():
        correct_answers = []
        answers = question_value['answers']
        for key, value in answers.items():
            if value['is_correct']:
                correct_answers.append(key[7:])

        result[question_key] = {'correct': correct_answers,
                                    'student': student_solutions[question_key]}

    return result


def calculate_mark_of_solution_by_id(solution_id):
    res = get_info_of_solution(solution_id)

    solution = json.loads(res[3])
    test_id = res[1]

    return calculate_mark(solution, test_id)


def get_param_of_test_created_by_username(username, *params):
    # Преобразование [(..., ..., ...), (..., ..., ...)] в [{name: ..., description: ..., date: ...}, {...}]

    resp = load_params_of_test_created_by_username(username, *params)

    lst = []
    for i in range(len(resp)):
        lst.append({})
        for j in range(len(params)):
            lst[i][params[j]] = resp[i][j]

    return lst


def load_assignments(student_id, class_id):
    '''
    class_id -> [{test_name, test_description, test_id}, ...]
    '''

    assignments = get_assignments(class_id)

    result = []

    for assignment in assignments:
        dct = {}
        test_info = get_param_of_test(assignment[1])

        test_id = assignment[1]
        if student_already_started_test(student_id, test_id):
            continue

        dct['test_id'] = assignment[1]
        dct['test_name'] = test_info[3]
        dct['test_description'] = test_info[4]

        result.append(dct)

    print(result)
    return result


def load_classes(teacher_id):
    all_classes = get_classes_created_by_username(teacher_id)

    result = []

    for classs in all_classes:
        dct = {}

        class_name = classs[2]
        class_id = classs[0]
        dct['class_name'] = class_name
        dct['class_id'] = class_id
        dct['students'] = []

        all_students = get_students_of_of_class(classs[0])
        for student in all_students:
            dct['students'].append({'id': student[0],
                                    'name': student[3],
                                    'familia': student[4]}
                                   )

        result.append(dct)

    return result


def load_solutions_created_by_teacher_of_student(student_id, teacher_id):
    all_solutions = get_solutions_of_student(student_id)

    res = []

    for solution in all_solutions:
        dct = {}

        test_id = solution[1]
        test_info = get_param_of_test(test_id)

        if test_info[1] != teacher_id:  # Учитель видит только выполнение своих тестов в портфолио ученика!
            continue

        dct['id'] = test_info[0]
        dct['name'] = test_info[3]
        dct['score'] = calculate_mark(json.loads(solution[3]), test_id)
        dct['max_score'] = calculate_max_ball(test_id)
        dct['time'] = solution[6]

        res.append(dct)

    res.sort(key=lambda x: datetime.strptime(x['time'], '%Y-%m-%d %H:%M:%S'), reverse=True)

    return res


def load_solutions_of_student(student_id):
    all_solutions = get_solutions_of_student(student_id)

    res = []

    for solution in all_solutions:
        dct = {}

        test_id = solution[1]
        test_info = get_param_of_test(test_id)

        dct['id'] = test_info[0]
        dct['name'] = test_info[3]
        dct['score'] = calculate_mark(json.loads(solution[3]), test_id)
        dct['max_score'] = calculate_max_ball(test_id)
        dct['time'] = solution[6]

        res.append(dct)

    res.sort(key=lambda x: datetime.strptime(x['time'], '%Y-%m-%d %H:%M:%S'), reverse=True)

    return res


def load_test_percentage_of_completion_of_class(test_id, class_id=None):
    solutions = get_test_solutions_of_class(test_id, class_id)

    all_questions = json.loads(get_param_of_test(test_id)[5])
    keys_for_questions = list(all_questions.keys())

    dct = {key[9:]: 0 for key in keys_for_questions}

    if len(solutions) == 0:
        return {}

    for question in keys_for_questions:
        for solution in solutions:
            student_answer = list(map(int, json.loads(solution[3])[question]))

            answers = all_questions[question]['answers']
            all_answers = []
            correct_answers = []
            incorrect_answers = []

            for answer_key, answer_value in answers.items():
                answer_id = answer_key[7:]
                is_correct = answer_value['is_correct']

                if is_correct:
                    correct_answers.append(int(answer_id))
                else:
                    incorrect_answers.append(int(answer_id))

                all_answers.append(int(answer_id))

            correctness = calculate_corectness(all_answers, incorrect_answers, correct_answers, student_answer)

            if correctness == 1:
                dct[question[9:]] += correctness

        dct[question[9:]] /= len(solutions)

    return dct


def load_test_percentage_of_completion(test_id):
    result = {}

    distinct_classes = get_distinct_classes_of_solution(test_id)

    for grade in distinct_classes:
        grade = grade[0]

        result[grade] = {
            'class_name': get_grade_name_by_id(grade),
            'class_data': load_test_percentage_of_completion_of_class(test_id, grade)
        }

    return result


def load_classes_where_teacher_is_co_teacher(teacher_id):
    all_classes = get_classes_where_username_is_co_teacher(teacher_id)

    result = []

    for classs in all_classes:
        dct = {}

        class_name = classs[2]
        class_id = classs[0]
        dct['class_name'] = class_name
        dct['class_id'] = class_id
        dct['students'] = []

        all_students = get_students_of_of_class(classs[0])
        for student in all_students:
            dct['students'].append({'id': student[0],
                                    'name': student[3],
                                    'familia': student[4]}
                                   )

        result.append(dct)

    return result


def load_possible_answers(test_id):
    test = json.loads(get_param_of_test(test_id)[5])

    for question_key, question_value in test.items():
        answers = question_value['answers']
        for answer_key, answer_value in answers.items():
            del test[question_key]['answers'][answer_key]['is_correct']

    return test
