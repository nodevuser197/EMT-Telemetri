const readline = require('readline');
const option1 = require('./commands/option1');
const option2 = require('./commands/option2');
const option3 = require('./commands/option3');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const promptUser = () => {
    console.log('Lütfen bir seçenek girin:');
    console.log('1: Seçenek 1');
    console.log('2: Seçenek 2');
    console.log('3: Seçenek 3');
    console.log('Çıkmak için "exit" yazın.');

    rl.question('Seçiminiz: ', (answer) => {
        switch (answer) {
            case '1':
                option1.execute();
                break;
            case '2':
                option2.execute();
                break;
            case '3':
                option3.execute();
                break;
            case 'exit':
                console.log('Uygulamadan çıkılıyor...');
                rl.close();
                return;
            default:
                console.log('Geçersiz seçenek, lütfen tekrar deneyin.');
        }
        promptUser();
    });
};

promptUser();