#include "../src/coach.h"
#include <cassert>
#include <iostream>
int main(){
    dm::Judge judge;
    dm::Frame f, prev;
    auto pass=[&](QString rule){return judge.pass(rule,f,prev,.1);};
    assert(!pass("check"));
    assert(!pass("playA"));
    f.fade=-1;
    assert(pass("left"));
    f.a.play=true;
    assert(pass("playA"));
    f.b.bass=.05;
    assert(pass("lowB"));
    f.b.sync=true;
    assert(pass("syncB"));
    f.b.play=true;
    assert(pass("playB"));
    f.fade=.05;
    assert(pass("middle"));
    f.a.bass=0;
    assert(pass("lowA"));
    f.b.bass=1;
    assert(pass("bassB"));
    f.fade=1;
    assert(pass("right"));
    assert(!pass("phrase"));
    f.a.practice=0;
    f.a.position=.25;
    assert(pass("phrase"));
    prev=f;
    assert(!pass("phrase"));
    prev.b.play=false;
    f.a.position=.27;
    assert(!pass("phrase") && judge.missed);
    f.a.bpm=f.b.bpm=120;
    f.b.sync=false;
    assert(pass("tempo"));
    for(int i=0;i<50;i++)assert(!pass("align"));
    f.b.practice=1;
    f.a.phase=.99;
    f.b.phase=.02;
    for(int i=0;i<30;i++)assert(!pass("align"));
    f.b.phase=.2;
    assert(!pass("align") && judge.held==0);
    f.b.phase=.01;
    for(int i=0;i<41;i++)pass("align");
    assert(pass("align"));
    judge={};
    f.fade=0;
    f.audible=true;
    f.peak=true;
    for(int i=0;i<100;i++)assert(!pass("clean"));
    f.peak=false;
    for(int i=0;i<81;i++)pass("clean");
    assert(pass("clean"));
    std::cout<<"Native coach checks passed\n";
}
