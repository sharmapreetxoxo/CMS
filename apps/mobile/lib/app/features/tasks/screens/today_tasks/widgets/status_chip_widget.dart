import 'package:flutter/material.dart';
import '../../../../../data/models/task/task_status.dart';
import '../../../../../utils/constants/app_sizes.dart';

/// Status badge. Its color slides to the new status when the task moves.
class StatusChipWidget extends StatelessWidget {
  const StatusChipWidget({super.key, required this.status, this.isSaving = false});

  final TaskStatus status;
  final bool isSaving;

  @override
  Widget build(BuildContext context) {
    return AnimatedContainer(
      duration: const Duration(milliseconds: 250),
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
      decoration: BoxDecoration(
        color: status.color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(AppSizes.radiusXs),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          AnimatedSwitcher(
            duration: const Duration(milliseconds: 200),
            child: isSaving
                ? SizedBox(
                    key: const ValueKey('saving'),
                    width: 14,
                    height: 14,
                    child: CircularProgressIndicator(strokeWidth: 2, color: status.color),
                  )
                : Icon(status.icon, key: ValueKey(status), size: 14, color: status.color),
          ),
          const SizedBox(width: 6),
          Text(
            status.label,
            style: TextStyle(color: status.inkColor, fontWeight: FontWeight.w600, fontSize: 13),
          ),
          const SizedBox(width: 2),
          Icon(Icons.expand_more_rounded, size: 16, color: status.inkColor),
        ],
      ),
    );
  }
}
