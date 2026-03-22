let selectedColor = "#ffffff"; 
let isDeleteMode = false;
let currentTagIndex = null;
let tagsData = JSON.parse(localStorage.getItem('savedTags'));
if (!tagsData) {
    tagsData = [];
}

const AI_API_KEY = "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"; 

document.onkeydown = function(e) {
    if (e.keyCode == 123 || 
        (e.ctrlKey && e.shiftKey && (e.keyCode == 'I'.charCodeAt(0) || e.keyCode == 'J'.charCodeAt(0))) || 
        (e.ctrlKey && e.keyCode == 'U'.charCodeAt(0))) {
        return false;
    }
};

document.addEventListener('contextmenu', function(e) { e.preventDefault(); });

function refreshTags() {
    const container = document.getElementById('tags-list');
    if (!container) return;
    container.innerHTML = ''; 

    tagsData.forEach(function(tag, index) {
        const tagDiv = document.createElement('div');
        tagDiv.className = 'tags';
        
        let activeClass = '';
        if (currentTagIndex === index) {
            activeClass = 'active-link';
        }
        
        tagDiv.innerHTML = `
            <a href="#" class="${activeClass}" onclick="handleTagClick(event, ${index})">
                <i class="fa-solid fa-tag" style="color: ${tag.color}"></i> 
                ${tag.name}
            </a>
        `;
        container.appendChild(tagDiv);
    });
}

function handleTagClick(event, index) {
    event.preventDefault();
    
    if (isDeleteMode) {
        tagsData.splice(index, 1);
        localStorage.setItem('savedTags', JSON.stringify(tagsData));
        currentTagIndex = null;
        document.getElementById('notecont').style.display = 'none';
        document.getElementById('note-controls').style.display = 'none';
        refreshTags();
    } else {
        currentTagIndex = index;
        document.getElementById('titletag').innerText = tagsData[index].name + " :";
        document.getElementById('note-controls').style.display = 'flex';
        document.getElementById('notecont').style.display = 'block';
        
        const noteArea = document.getElementById('note');
        let noteContent = tagsData[index].content;
        if (!noteContent) {
            noteContent = "";
        }
        noteArea.value = noteContent;

        updateTextDirection(noteArea);

        let savedSize = tagsData[index].fontSize;
        if (!savedSize) {
            savedSize = "13";
        }
        noteArea.style.fontSize = savedSize + "px";
        document.getElementById('font-size-val').innerText = savedSize;

        let savedColor = tagsData[index].fontColor;
        if (!savedColor) {
            savedColor = "#ffffff";
        }
        noteArea.style.color = savedColor;
        document.getElementById('color-picker').value = savedColor;
        
        refreshTags();
        
        if (window.innerWidth <= 768) {
            document.querySelector('.sidebar').classList.remove('active');
        }
    }
}

function updateTextDirection(elem) {
    if (!elem.value) return;
    let firstChar = elem.value[0];
    let isArabic = /[\u0600-\u06FF]/.test(firstChar);
    if (isArabic) {
        elem.style.direction = "rtl";
        elem.style.textAlign = "right";
    } else {
        elem.style.direction = "ltr";
        elem.style.textAlign = "left";
    }
}

document.getElementById('note').oninput = function() {
    if (currentTagIndex !== null) {
        tagsData[currentTagIndex].content = this.value;
        localStorage.setItem('savedTags', JSON.stringify(tagsData));
        updateTextDirection(this);
    }
};

document.getElementById('ai-magic-btn').onclick = async function() {
    const noteArea = document.getElementById('note');
    const text = noteArea.value;
    const loader = document.getElementById('ai-loader');

    if (!text.trim()) {
        alert("You Don't write anyThing :)");
        return;
    }

    if (loader) {
        loader.style.display = 'block';
    }
    this.disabled = true;

    try {
        const url = "https://openrouter.ai/api/v1/chat/completions";
        const response = await fetch(url, {
            method: "POST",
            headers: { 
                "Content-Type": "application/json",
                "Authorization": `Bearer ${AI_API_KEY}` 
            },
            body: JSON.stringify({
                model: "gpt-3.5-turbo", 
                messages: [
                    {
                        role: "system",
                        content: "You are an expert text editor. Return ONLY the final corrected text don't write an excuse or any thing in text area only fix the grammer and text"
                    },
                    {
                        role: "user",
                        content: text
                    }
                ],
                temperature: 0.3
            })
        });

        const data = await response.json();
        if (!response.ok) {
            let errorMsg = "OpenAI API Error";
            if (data.error) {
                errorMsg = data.error.message;
            }
            throw new Error(errorMsg);
        }
        
        if (data.choices && data.choices[0].message) {
            let result = data.choices[0].message.content.trim();
            noteArea.value = result;
            if (currentTagIndex !== null) {
                tagsData[currentTagIndex].content = result;
                localStorage.setItem('savedTags', JSON.stringify(tagsData));
            }
            updateTextDirection(noteArea);
        }
    } catch (error) {
        alert("خطأ: " + error.message);
    } finally {
        if (loader) {
            loader.style.display = 'none';
        }
        this.disabled = false;
    }
};

document.getElementById('increase').onclick = function() {
    let span = document.getElementById('font-size-val');
    let currentSize = parseInt(span.innerText);
    if (currentSize < 50) {
        currentSize += 2;
        span.innerText = currentSize;
        document.getElementById('note').style.fontSize = currentSize + "px";
        if (currentTagIndex !== null) {
            tagsData[currentTagIndex].fontSize = currentSize;
            localStorage.setItem('savedTags', JSON.stringify(tagsData));
        }
    }
};

document.getElementById('decrease').onclick = function() {
    let span = document.getElementById('font-size-val');
    let currentSize = parseInt(span.innerText);
    if (currentSize > 10) {
        currentSize -= 2;
        span.innerText = currentSize;
        document.getElementById('note').style.fontSize = currentSize + "px";
        if (currentTagIndex !== null) {
            tagsData[currentTagIndex].fontSize = currentSize;
            localStorage.setItem('savedTags', JSON.stringify(tagsData));
        }
    }
};

document.getElementById('font-picker').onchange = function() {
    document.getElementById('note').style.fontFamily = this.value;
};

document.getElementById('color-picker').onchange = function() {
    const noteArea = document.getElementById('note');
    const newColor = this.value;
    noteArea.style.color = newColor;

    if (currentTagIndex !== null) {
        tagsData[currentTagIndex].fontColor = newColor;
        localStorage.setItem('savedTags', JSON.stringify(tagsData));
    }
};

document.getElementById('add').onclick = function() {
    document.getElementById('tageditor').style.display = 'block';
};

document.getElementById('deny').onclick = function() {
    document.getElementById('tageditor').style.display = 'none';
};

document.getElementById('done').onclick = function() {
    let nameInput = document.getElementById('name');
    if (nameInput.value.trim() !== "") {
        tagsData.push({ 
            name: nameInput.value, 
            color: selectedColor, 
            content: "", 
            fontSize: 13,
            fontColor: "#ffffff" 
        });
        localStorage.setItem('savedTags', JSON.stringify(tagsData));
        refreshTags();
        document.getElementById('tageditor').style.display = 'none';
        nameInput.value = "";
    }
};

document.querySelectorAll('.color-dot').forEach(function(dot) {
    dot.onclick = function() {
        selectedColor = this.style.backgroundColor;
        document.querySelectorAll('.color-dot').forEach(function(d) {
            d.style.border = '2px solid transparent';
        });
        this.style.border = '2px solid white';
    };
});

document.getElementById('deletetag').onclick = function() {
    isDeleteMode = !isDeleteMode;
    if (isDeleteMode) {
        this.style.boxShadow = '0 0 15px #ff2222';
        document.body.style.cursor = 'crosshair';
    } else {
        this.style.boxShadow = 'none';
        document.body.style.cursor = 'default';
    }
};

document.getElementById('bold-btn').onclick = function() {
    const noteArea = document.getElementById('note');
    let isBold = false;
    if (noteArea.style.fontWeight === "bold") {
        isBold = true;
    }
    
    if (isBold) {
        noteArea.style.fontWeight = "normal";
        this.style.background = "none";
        this.style.color = "#fff";
    } else {
        noteArea.style.fontWeight = "bold";
        this.style.background = "#363636";
        this.style.color = "#00e1ff";
    }

    if (currentTagIndex !== null) {
        tagsData[currentTagIndex].isBold = !isBold;
        localStorage.setItem('savedTags', JSON.stringify(tagsData));
    }
};

const themeToggle = document.getElementById('theme-toggle');

// dark mode , light mode

// --- وظيفة تبديل الـ Light & Dark Mode مع الحفظ التلقائي ---
document.getElementById('theme-toggle').onclick = function(e) {
    e.preventDefault();
    
    // تبديل الكلاس في الـ body
    document.body.classList.toggle('light-mode');
    
    let themeIcon = this.querySelector('i');
    let themeText = document.getElementById('theme-text');
    
    // التحقق من المود الحالي بعد التبديل
    if (document.body.classList.contains('light-mode')) {
        localStorage.setItem('theme', 'light'); // حفظ في المتصفح
        themeText.innerText = "Light Mode";
        themeIcon.className = "fa-solid fa-sun";
    } else {
        localStorage.setItem('theme', 'dark'); // حفظ في المتصفح
        themeText.innerText = "Dark Mode";
        themeIcon.className = "fa-solid fa-moon";
    }
};

// --- الدالة التي تعمل عند تحميل الصفحة ---
window.onload = function() {
    // 1. استرجاع الثيم المحفوظ
    let savedTheme = localStorage.getItem('theme');
    
    if (savedTheme === 'light') {
        document.body.classList.add('light-mode');
        // تحديث شكل الزرار والقائمة بناءً على المود المحفوظ
        let themeIcon = document.querySelector('#theme-toggle i');
        let themeText = document.getElementById('theme-text');
        if (themeText) {
            themeText.innerText = "Light Mode";
        }
        if (themeIcon) {
            themeIcon.className = "fa-solid fa-sun";
        }
    }
    
    // 2. تحديث قائمة التاقات (النوته)
    refreshTags();
};

// --- وظيفة مسح نص النوتة الحالية ---
document.getElementById('clear-note').onclick = function(e) {
    e.preventDefault();
    if (currentTagIndex !== null) {
        if (confirm("هل أنت متأكد من مسح محتوى هذه النوتة؟")) {
            const noteArea = document.getElementById('note');
            noteArea.value = "";
            tagsData[currentTagIndex].content = "";
            localStorage.setItem('savedTags', JSON.stringify(tagsData));
        }
    } else {
        alert("اختار تاق الأول عشان تمسح اللي جواه!");
    }
};

document.getElementById('mobile-menu-btn').onclick = function() {
    document.querySelector('.sidebar').classList.toggle('active');
};

window.onload = refreshTags;