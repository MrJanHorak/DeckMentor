#pragma once
#include <QDialog>
#include <memory>

namespace mixxx { class CoreServices; }
class Mentor final : public QDialog {
  public:
    Mentor(QWidget* parent, std::shared_ptr<mixxx::CoreServices> core);
    ~Mentor() override;
    void openStudio();
  private:
    void hideEvent(QHideEvent* event) override;
    struct Studio;
    std::unique_ptr<Studio> studio;
};
