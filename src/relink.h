#pragma once
#include <QFileInfo>
#include <QString>

namespace dm {
// The setter changes only the set entry. Persist either the whole set or
// restore the original path when the transaction fails.
template<typename SetPath,typename Save>
bool relinkFile(QString original,const QString& replacement,SetPath setPath,Save save) {
    if(replacement.isEmpty() || !QFileInfo(replacement).isFile())return false;
    setPath(replacement);
    if(save())return true;
    setPath(original);
    return false;
}
}
