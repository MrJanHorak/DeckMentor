// Link this test object only into a dedicated smoke-test executable.
// Run with a temporary HOME, QT_QPA_PLATFORM=offscreen and --safe-mode.
#include <QtWidgets>

static void startupCheck() {
    if (qEnvironmentVariable("QT_QPA_PLATFORM")!="offscreen") return;
    auto* timer=new QTimer(qApp);
    QObject::connect(timer,&QTimer::timeout,qApp,[timer,loaded=false,ready=false]() mutable {
        if (auto* file=qobject_cast<QFileDialog*>(QApplication::activeModalWidget())) {
            file->reject();
            return;
        }
        if (auto* msg=qobject_cast<QMessageBox*>(QApplication::activeModalWidget())) {
            if(msg->windowTitle().contains("hide the menu bar")) {msg->defaultButton()->click(); return;}
            for(auto* button:msg->buttons()) {
                if(button->text().remove('&')=="Continue") {
                    button->click();
                    return;
                }
            }
            qInfo()<<"Waiting for"<<msg->windowTitle()<<msg->text();
            return;
        }
        for(QWidget* w:QApplication::topLevelWidgets()){
            if(!w->isVisible()||!w->windowTitle().startsWith("DeckMentor   /")) continue;
            if(!loaded){
                for(auto* b:w->findChildren<QPushButton*>()){
                    if(b->text()=="Load pair"){
                        loaded=true;
                        b->click();
                        return;
                    }
                }
            }
            for(auto* l:w->findChildren<QLabel*>()){
                if(l->text().contains("Glass Arcade")&&l->text().contains("Velvet Line")){
                    if (!ready) {
                        qInfo()<<"DeckMentor pair loaded successfully"<<l->text();
                        for(auto* box:w->findChildren<QComboBox*>()){
                            int index=box->findText("First smooth blend");
                            if (index>=0) {
                                box->setCurrentIndex(index);
                                ready=true;
                                return;
                            }
                        }
                    }
                    for(auto* note:w->findChildren<QLabel*>()){
                        auto text=note->text();
                        if(text=="SESSION COMPLETE") {
                            qInfo()<<"DeckMentor transition complete";
                            timer->stop();
                            QCoreApplication::exit(0);
                            return;
                        }
                        if(!text.startsWith("STEP  "))continue;
                        auto buttons=w->findChildren<QPushButton*>();
                        auto click=[&](QString pattern,int deck) {
                            for(auto* b:buttons)if(b->text().contains(pattern)&&deck--==0){b->click();break;}
                        };
                        auto* fader=w->findChild<QSlider*>();
                        int step=text.mid(6,1).toInt();
                        static int previous=0;
                        if(step==previous)return;
                        previous=step;
                        qInfo()<<"Testing step"<<step;
                        switch(step){
                        case 1:w->grab().save("native-preview.png"); fader->setValue(-100);break;
                        case 2:click("▶",0);break;
                        case 3:click("LOW",1);break;
                        case 4:click("Sync",1);break;
                        case 5:click("▶",1);break;
                        case 6:fader->setValue(0);break;
                        case 7:click("LOW",0);break;
                        case 8:click("12:00",1);break;
                        case 9:fader->setValue(100);break;
                        }
                        return;
                    }
                }
            }
        }
    });
    timer->start(200);
}
Q_COREAPP_STARTUP_FUNCTION(startupCheck)
