import 'package:flutter/material.dart';
import 'package:get/get.dart';
import '../../../utils/constants/app_colors.dart';

/// The four task states. The server decides which moves are allowed;
/// the app only shows the moves it gets back in `allowedStatuses`.
enum TaskStatus {
  todo('todo', 'status_todo', AppColors.todo, AppColors.todoInk, Icons.radio_button_unchecked_rounded),
  inProgress('in_progress', 'status_in_progress', AppColors.inProgress, AppColors.inProgressInk,
      Icons.timelapse_rounded),
  blocked('blocked', 'status_blocked', AppColors.blocked, AppColors.blockedInk, Icons.block_rounded),
  done('done', 'status_done', AppColors.done, AppColors.doneInk, Icons.check_circle_rounded);

  const TaskStatus(this.value, this.labelKey, this.color, this.inkColor, this.icon);

  final String value;
  final String labelKey;
  final Color color; // fills and icons
  final Color inkColor; // text on a light background
  final IconData icon;

  String get label => labelKey.tr;

  static TaskStatus fromValue(String value) =>
      TaskStatus.values.firstWhere((s) => s.value == value, orElse: () => TaskStatus.todo);
}
