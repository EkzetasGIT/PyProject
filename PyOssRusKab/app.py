from flask import Flask, render_template, jsonify, request
import random
import os

app = Flask(__name__)

# Загрузка словаря из файла
def load_dictionary():
    dictionary = []
    file_path = os.path.join(os.path.dirname(__file__), 'RusKabOsset.txt')
    
    with open(file_path, 'r', encoding='utf-8') as f:
        for line in f:
            line = line.strip()
            if line:
                parts = line.split('-')
                if len(parts) == 3:
                    dictionary.append({
                        'russian': parts[0],
                        'kabardian': parts[1],
                        'ossetian': parts[2]
                    })
    return dictionary

# Глобальная переменная для хранения словаря
dictionary = load_dictionary()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/get_word', methods=['GET'])
def get_word():
    """Получить случайное слово и варианты ответов"""
    if not dictionary:
        return jsonify({'error': 'Словарь пуст'}), 500
    
    # Выбираем случайное слово
    word_data = random.choice(dictionary)
    
    # Получаем все переводы для генерации неправильных вариантов
    all_kabardian = [item['kabardian'] for item in dictionary if item['kabardian'] != word_data['kabardian']]
    all_ossetian = [item['ossetian'] for item in dictionary if item['ossetian'] != word_data['ossetian']]
    
    # Генерируем варианты для кабардинского (1 правильный + 2 неправильных)
    kabardian_options = [word_data['kabardian']]
    kabardian_options.extend(random.sample(all_kabardian, min(2, len(all_kabardian))))
    random.shuffle(kabardian_options)
    
    # Генерируем варианты для осетинского (1 правильный + 2 неправильных)
    ossetian_options = [word_data['ossetian']]
    ossetian_options.extend(random.sample(all_ossetian, min(2, len(all_ossetian))))
    random.shuffle(ossetian_options)
    
    return jsonify({
        'russian': word_data['russian'],
        'kabardian_options': kabardian_options,
        'ossetian_options': ossetian_options,
        'correct_kabardian': word_data['kabardian'],
        'correct_ossetian': word_data['ossetian']
    })

@app.route('/api/check_answer', methods=['POST'])
def check_answer():
    """Проверить правильность ответов"""
    data = request.json
    word = data.get('word')
    kabardian_answer = data.get('kabardian_answer')
    ossetian_answer = data.get('ossetian_answer')
    
    # Находим правильные переводы
    word_data = next((item for item in dictionary if item['russian'] == word), None)
    
    if not word_data:
        return jsonify({'error': 'Слово не найдено'}), 404
    
    is_kabardian_correct = kabardian_answer == word_data['kabardian']
    is_ossetian_correct = ossetian_answer == word_data['ossetian']
    
    return jsonify({
        'kabardian_correct': is_kabardian_correct,
        'ossetian_correct': is_ossetian_correct,
        'correct_kabardian': word_data['kabardian'],
        'correct_ossetian': word_data['ossetian']
    })

if __name__ == '__main__':
    app.run(debug=True)

