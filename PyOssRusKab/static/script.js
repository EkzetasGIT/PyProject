let currentWordData = null;
let ossetianAnswer = null;
let kabardianAnswer = null;

// Загрузка нового слова при загрузке страницы
window.addEventListener('DOMContentLoaded', () => {
    loadNewWord();
});

// Загрузка нового слова
async function loadNewWord() {
    try {
        const response = await fetch('/api/get_word');
        const data = await response.json();
        
        currentWordData = data;
        ossetianAnswer = null;
        kabardianAnswer = null;
        
        // Отображаем русское слово
        document.getElementById('russianWord').textContent = data.russian;
        
        // Очищаем зоны ответов
        clearDropZone('ossetian');
        clearDropZone('kabardian');
        
        // Создаем варианты для осетинского
        createOptions('ossetianOptions', data.ossetian_options, 'ossetian');
        
        // Создаем варианты для кабардинского
        createOptions('kabardianOptions', data.kabardian_options, 'kabardian');
        
        // Сбрасываем состояние кнопок
        document.getElementById('checkBtn').disabled = true;
        document.getElementById('checkBtn').style.display = 'block';
        document.getElementById('nextBtn').style.display = 'none';
        document.getElementById('result').style.display = 'none';
        
    } catch (error) {
        console.error('Ошибка при загрузке слова:', error);
        alert('Ошибка при загрузке слова. Попробуйте обновить страницу.');
    }
}

// Создание вариантов ответов
function createOptions(containerId, options, type) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    
    options.forEach((option, index) => {
        const wordElement = document.createElement('div');
        wordElement.className = 'option-word';
        wordElement.textContent = option;
        wordElement.draggable = true;
        wordElement.id = `${type}-option-${index}`;
        wordElement.dataset.word = option;
        wordElement.dataset.type = type;
        
        wordElement.addEventListener('dragstart', drag);
        
        container.appendChild(wordElement);
    });
}

// Очистка зоны ответа
function clearDropZone(type) {
    const dropZone = document.getElementById(`${type}DropZone`);
    dropZone.innerHTML = '<span class="placeholder">Перетащите слово сюда</span>';
    dropZone.classList.remove('has-answer');
    
    // Возвращаем все варианты в исходное состояние
    const options = document.querySelectorAll(`.option-word[data-type="${type}"]`);
    options.forEach(option => {
        option.classList.remove('used');
    });
}

// Drag and Drop функции
function allowDrop(ev) {
    ev.preventDefault();
    ev.currentTarget.classList.add('drag-over');
}

function drag(ev) {
    ev.dataTransfer.setData('text', ev.target.dataset.word);
    ev.dataTransfer.setData('type', ev.target.dataset.type);
    ev.dataTransfer.setData('elementId', ev.target.id);
}

function drop(ev, targetType) {
    ev.preventDefault();
    ev.currentTarget.classList.remove('drag-over');
    
    const word = ev.dataTransfer.getData('text');
    const sourceType = ev.dataTransfer.getData('type');
    const elementId = ev.dataTransfer.getData('elementId');
    
    // Проверяем, что слово перетаскивается в правильную зону
    if (sourceType !== targetType) {
        alert(`Это слово для ${sourceType === 'ossetian' ? 'осетинского' : 'кабардинского'} перевода!`);
        return;
    }
    
    // Удаляем предыдущий ответ из этой зоны, если он был
    if (targetType === 'ossetian' && ossetianAnswer) {
        const prevElement = document.querySelector(`.option-word[data-word="${ossetianAnswer}"][data-type="ossetian"]`);
        if (prevElement) {
            prevElement.classList.remove('used');
        }
    }
    if (targetType === 'kabardian' && kabardianAnswer) {
        const prevElement = document.querySelector(`.option-word[data-word="${kabardianAnswer}"][data-type="kabardian"]`);
        if (prevElement) {
            prevElement.classList.remove('used');
        }
    }
    
    // Устанавливаем новый ответ
    if (targetType === 'ossetian') {
        ossetianAnswer = word;
    } else {
        kabardianAnswer = word;
    }
    
    // Отображаем слово в зоне ответа
    const dropZone = ev.currentTarget;
    dropZone.innerHTML = `<div class="dropped-word">${word}</div>`;
    dropZone.classList.add('has-answer');
    
    // Помечаем вариант как использованный
    const sourceElement = document.getElementById(elementId);
    if (sourceElement) {
        sourceElement.classList.add('used');
    }
    
    // Активируем кнопку проверки, если оба ответа заполнены
    if (ossetianAnswer && kabardianAnswer) {
        document.getElementById('checkBtn').disabled = false;
    }
}

// Удаление эффекта drag-over при уходе мыши
document.addEventListener('dragleave', (ev) => {
    if (ev.target.classList.contains('drop-zone')) {
        ev.target.classList.remove('drag-over');
    }
});

// Проверка ответов
async function checkAnswers() {
    if (!ossetianAnswer || !kabardianAnswer) {
        alert('Пожалуйста, заполните оба ответа!');
        return;
    }
    
    try {
        const response = await fetch('/api/check_answer', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                word: currentWordData.russian,
                ossetian_answer: ossetianAnswer,
                kabardian_answer: kabardianAnswer
            })
        });
        
        const result = await response.json();
        
        // Отображаем результат
        const resultDiv = document.getElementById('result');
        const ossetianCorrect = result.ossetian_correct;
        const kabardianCorrect = result.kabardian_correct;
        
        if (ossetianCorrect && kabardianCorrect) {
            resultDiv.textContent = '🎉 Отлично! Оба перевода правильные!';
            resultDiv.className = 'result success';
        } else if (ossetianCorrect || kabardianCorrect) {
            let message = 'Частично правильно:\n';
            if (!ossetianCorrect) {
                message += `Осетинский: правильный ответ - "${result.correct_ossetian}"\n`;
            }
            if (!kabardianCorrect) {
                message += `Кабардинский: правильный ответ - "${result.correct_kabardian}"`;
            }
            resultDiv.textContent = message;
            resultDiv.className = 'result partial';
        } else {
            resultDiv.innerHTML = `Неправильно!<br>Осетинский: "${result.correct_ossetian}"<br>Кабардинский: "${result.correct_kabardian}"`;
            resultDiv.className = 'result error';
        }
        
        resultDiv.style.display = 'block';
        
        // Показываем кнопку следующего слова
        document.getElementById('checkBtn').style.display = 'none';
        document.getElementById('nextBtn').style.display = 'block';
        
    } catch (error) {
        console.error('Ошибка при проверке ответов:', error);
        alert('Ошибка при проверке ответов. Попробуйте еще раз.');
    }
}

